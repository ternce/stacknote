import { useEffect, useMemo, useRef, useState } from 'react'
import type { CanvasElement } from '../types'

type Tool = 'write' | 'pen' | 'rect' | 'arrow' | 'eraser'
const uid = () => Math.random().toString(36).slice(2, 10)

interface SmartNoteEditorProps {
  text: string
  onTextChange?: (value: string) => void
  elements: CanvasElement[]
  onElementsChange?: (value: CanvasElement[]) => void
  expanded?: boolean
  readOnly?: boolean
  placeholder?: string
}

export function SmartNoteEditor({
  text,
  onTextChange,
  elements,
  onElementsChange,
  expanded = false,
  readOnly = false,
  placeholder = 'Write normally here. Switch to Draw when you want to annotate the same note…',
}: SmartNoteEditorProps) {
  const [tool, setTool] = useState<Tool>('write')
  const [drawing, setDrawing] = useState<CanvasElement | null>(null)
  const [surfaceHeight, setSurfaceHeight] = useState(expanded ? 560 : 300)
  const [undoStack, setUndoStack] = useState<CanvasElement[][]>([])
  const [redoStack, setRedoStack] = useState<CanvasElement[][]>([])
  const surfaceRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const marker = useMemo(() => `smart-note-arrow-${uid()}`, [])

  useEffect(() => {
    if (expanded) setSurfaceHeight(h => Math.max(h, 560))
  }, [expanded])

  // Keep long notes readable without adding an independent textarea scroll area.
  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = '1px'
    const wanted = Math.max(expanded ? 540 : 280, ta.scrollHeight + 36)
    ta.style.height = '100%'
    setSurfaceHeight(h => Math.max(h, wanted))
  }, [text, expanded])

  const pos = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const ctm = svg.getScreenCTM()
    if (ctm) {
      const point = svg.createSVGPoint()
      point.x = e.clientX
      point.y = e.clientY
      const local = point.matrixTransform(ctm.inverse())
      return { x: local.x, y: local.y }
    }
    const r = svg.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const start = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly || tool === 'write' || !onElementsChange) return
    const p = pos(e)
    if (tool === 'pen') setDrawing({ id: uid(), kind: 'pen', points: [p] })
    if (tool === 'rect' || tool === 'arrow') setDrawing({ id: uid(), kind: tool, x: p.x, y: p.y, x2: p.x, y2: p.y })
    svgRef.current?.setPointerCapture(e.pointerId)
  }

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawing) return
    const p = pos(e)
    if (drawing.kind === 'pen') setDrawing({ ...drawing, points: [...(drawing.points ?? []), p] })
    else setDrawing({ ...drawing, x2: p.x, y2: p.y })
  }

  const commitElements = (next: CanvasElement[]) => {
    if (!onElementsChange) return
    setUndoStack(stack => [...stack, JSON.parse(JSON.stringify(elements))].slice(-40))
    setRedoStack([])
    onElementsChange(next)
  }

  const undo = () => {
    const prev = undoStack[undoStack.length - 1]
    if (!prev || !onElementsChange) return
    setUndoStack(s => s.slice(0, -1))
    setRedoStack(s => [...s, JSON.parse(JSON.stringify(elements))].slice(-40))
    onElementsChange(JSON.parse(JSON.stringify(prev)))
  }
  const redo = () => {
    const next = redoStack[redoStack.length - 1]
    if (!next || !onElementsChange) return
    setRedoStack(s => s.slice(0, -1))
    setUndoStack(s => [...s, JSON.parse(JSON.stringify(elements))].slice(-40))
    onElementsChange(JSON.parse(JSON.stringify(next)))
  }

  const end = () => {
    if (drawing && onElementsChange) commitElements([...elements, drawing])
    setDrawing(null)
  }

  const erase = (id: string) => {
    if (tool === 'eraser' && onElementsChange) commitElements(elements.filter(el => el.id !== id))
  }

  const shown = drawing ? [...elements, drawing] : elements
  const pathOf = (pts: Array<{ x: number; y: number }>) => pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ')

  return (
    <div className="space-y-2">
      {!readOnly && (
        <div className="flex items-center gap-1 flex-wrap">
          <button type="button" onClick={() => setTool('write')} className={`px-3 py-1.5 rounded-md text-[11px] border ${tool === 'write' ? 'bg-[rgba(214,173,58,.18)] border-[rgba(214,173,58,.45)] text-[#d9e8f6]' : 'border-[rgba(255,255,255,.07)] text-[#6f7b8e] hover:text-[#aab4c3]'}`}>Write</button>
          <div className="w-px h-5 bg-[rgba(255,255,255,.07)] mx-1" />
          {(['pen', 'rect', 'arrow', 'eraser'] as Tool[]).map(t => (
            <button key={t} type="button" onClick={() => setTool(t)} className={`px-2.5 py-1.5 rounded-md text-[11px] border capitalize ${tool === t ? 'bg-[rgba(214,173,58,.18)] border-[rgba(214,173,58,.45)] text-[#d9e8f6]' : 'border-[rgba(255,255,255,.07)] text-[#6f7b8e] hover:text-[#aab4c3]'}`}>{t}</button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={undo} disabled={!undoStack.length} className="px-2 py-1 rounded text-[10px] text-[#6f7b8e] border border-[rgba(255,255,255,.07)] disabled:opacity-30 hover:text-[#c8d5d1]">Undo</button>
            <button type="button" onClick={redo} disabled={!redoStack.length} className="px-2 py-1 rounded text-[10px] text-[#6f7b8e] border border-[rgba(255,255,255,.07)] disabled:opacity-30 hover:text-[#c8d5d1]">Redo</button>
            <span className="text-[10px] text-[#374153] ml-1">{tool === 'write' ? 'Typing mode' : 'Drawing over this note'}</span>
          </div>
          {elements.length > 0 && <button type="button" onClick={() => commitElements([])} className="px-2 py-1 rounded text-[10px] text-red-400 border border-red-400/20 hover:bg-red-400/10">Clear drawing</button>}
        </div>
      )}

      <div
        ref={surfaceRef}
        className={`relative rounded-xl border border-[rgba(255,255,255,.08)] bg-[#080c14] overflow-hidden ${!readOnly ? 'resize-y' : ''}`}
        style={{ height: surfaceHeight, minHeight: readOnly ? 160 : 220 }}
        onMouseUp={() => {
          const el = surfaceRef.current
          if (el && !readOnly) setSurfaceHeight(Math.max(220, el.getBoundingClientRect().height))
        }}
      >
        <textarea
          ref={textareaRef}
          value={text}
          onChange={e => onTextChange?.(e.target.value)}
          readOnly={readOnly}
          placeholder={placeholder}
          spellCheck={false}
          className={`absolute inset-0 w-full h-full bg-transparent border-0 outline-none px-4 py-4 text-[13px] leading-6 text-[#b4bfcd] placeholder:text-[#303b4b] font-sans whitespace-pre-wrap resize-none ${tool === 'write' || readOnly ? 'pointer-events-auto' : 'pointer-events-none select-none'} ${readOnly ? 'cursor-default' : ''}`}
        />

        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={`0 0 ${surfaceRef.current?.clientWidth || 1000} ${surfaceRef.current?.clientHeight || surfaceHeight}`}
          preserveAspectRatio="none"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className={`absolute inset-0 touch-none select-none ${readOnly || tool === 'write' ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'}`}
        >
          <defs>
            <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#8fb7e8" /></marker>
          </defs>
          {shown.map(el => {
            if (el.kind === 'pen') return <path key={el.id} d={pathOf(el.points ?? [])} fill="none" stroke="#d7e2de" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" onPointerDown={e => { e.stopPropagation(); erase(el.id) }} />
            if (el.kind === 'rect') return <rect key={el.id} x={Math.min(el.x ?? 0, el.x2 ?? 0)} y={Math.min(el.y ?? 0, el.y2 ?? 0)} width={Math.abs((el.x2 ?? 0) - (el.x ?? 0))} height={Math.abs((el.y2 ?? 0) - (el.y ?? 0))} rx="8" fill="rgba(214,173,58,.06)" stroke="#8fb7e8" strokeWidth="2" onPointerDown={e => { e.stopPropagation(); erase(el.id) }} />
            if (el.kind === 'arrow') return <line key={el.id} x1={el.x} y1={el.y} x2={el.x2} y2={el.y2} stroke="#8fb7e8" strokeWidth="2" markerEnd={`url(#${marker})`} onPointerDown={e => { e.stopPropagation(); erase(el.id) }} />
            // Legacy board text remains visible; new text is typed normally in the note.
            if (el.kind === 'text') return <text key={el.id} x={el.x} y={el.y} fill="#dce3ee" fontSize="16" fontFamily="Inter, sans-serif">{el.text}</text>
            return null
          })}
        </svg>
      </div>
      {!readOnly && <p className="text-[10px] text-[#374153]">Write is a normal note editor. Switch to Pen / Rectangle / Arrow only when you want to annotate the same page. Drag the lower-right edge to resize.</p>}
    </div>
  )
}
