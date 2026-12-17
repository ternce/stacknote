import { useMemo, useRef, useState } from 'react'
import type { CanvasElement } from '../types'

type Tool = 'select' | 'pen' | 'rect' | 'arrow' | 'text' | 'eraser'
const uid = () => Math.random().toString(36).slice(2, 10)

export function CanvasEditor({ value, onChange, height = 460 }: { value: CanvasElement[]; onChange: (v: CanvasElement[]) => void; height?: number }) {
  const [tool, setTool] = useState<Tool>('select')
  const [drawing, setDrawing] = useState<CanvasElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const svgRef = useRef<SVGSVGElement>(null)

  const pos = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }

    // Pointer coordinates arrive in screen/client pixels, while board elements
    // live in SVG viewBox coordinates. The SVG is responsive, so its rendered
    // size is almost never 1000x650. Using only the element's bounding rect
    // makes strokes drift away from the cursor as the SVG is scaled.
    // getScreenCTM() includes the responsive viewBox transform, aspect-ratio
    // letterboxing and the current zoom, so inverting it gives the exact board
    // coordinate under the pointer.
    const ctm = svg.getScreenCTM()
    if (ctm) {
      const point = svg.createSVGPoint()
      point.x = e.clientX
      point.y = e.clientY
      const local = point.matrixTransform(ctm.inverse())
      return { x: local.x, y: local.y }
    }

    // Defensive fallback for environments where getScreenCTM is unavailable.
    const r = svg.getBoundingClientRect()
    const viewBox = svg.viewBox.baseVal
    return {
      x: viewBox.x + ((e.clientX - r.left) / Math.max(r.width, 1)) * viewBox.width,
      y: viewBox.y + ((e.clientY - r.top) / Math.max(r.height, 1)) * viewBox.height,
    }
  }

  const start = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = pos(e)
    if (tool === 'text') {
      const text = window.prompt('Text')
      if (text?.trim()) onChange([...value, { id: uid(), kind: 'text', x: p.x, y: p.y, text: text.trim() }])
      return
    }
    if (tool === 'eraser') return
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
  const end = () => { if (drawing) onChange([...value, drawing]); setDrawing(null) }
  const elements = drawing ? [...value, drawing] : value
  const pathOf = (pts: Array<{x:number;y:number}>) => pts.map((p,i)=>`${i?'L':'M'} ${p.x} ${p.y}`).join(' ')
  const marker = useMemo(() => `arrow-${Math.random().toString(36).slice(2)}`, [])

  const erase = (id: string) => { if (tool === 'eraser') onChange(value.filter(v => v.id !== id)) }

  return <div className="space-y-2">
    <div className="flex items-center gap-1 flex-wrap">
      {(['select','pen','rect','arrow','text','eraser'] as Tool[]).map(t => <button key={t} type="button" onClick={()=>setTool(t)} className={`px-2.5 py-1.5 rounded-md text-[11px] border capitalize ${tool===t?'bg-[rgba(214,173,58,.18)] border-[rgba(214,173,58,.45)] text-[#d9e8f6]':'border-[rgba(255,255,255,.07)] text-[#6f7b8e] hover:text-[#aab4c3]'}`}>{t}</button>)}
      <span className="ml-auto flex items-center gap-1 text-[11px] text-[#566276]">
        <button type="button" onClick={()=>setZoom(z=>Math.max(.5,z-.1))} className="px-2 py-1 rounded border border-[rgba(255,255,255,.07)]">−</button>
        {Math.round(zoom*100)}%
        <button type="button" onClick={()=>setZoom(z=>Math.min(2,z+.1))} className="px-2 py-1 rounded border border-[rgba(255,255,255,.07)]">+</button>
        <button type="button" onClick={()=>onChange([])} className="ml-2 px-2 py-1 rounded text-red-400 border border-red-400/20">Clear</button>
      </span>
    </div>
    <div className="rounded-xl border border-[rgba(255,255,255,.08)] bg-[#080c14] overflow-auto" style={{height}}>
      <svg ref={svgRef} width="100%" height="100%" viewBox={`0 0 ${1000/zoom} ${650/zoom}`} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className="touch-none select-none cursor-crosshair" style={{backgroundImage:'radial-gradient(rgba(255,255,255,.08) 1px, transparent 1px)',backgroundSize:'20px 20px'}}>
        <defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#8fb7e8"/></marker></defs>
        {elements.map(el => {
          if (el.kind==='pen') return <path key={el.id} d={pathOf(el.points??[])} fill="none" stroke="#d0d8e4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" onPointerDown={e=>{e.stopPropagation();erase(el.id)}}/>
          if (el.kind==='rect') return <rect key={el.id} x={Math.min(el.x??0,el.x2??0)} y={Math.min(el.y??0,el.y2??0)} width={Math.abs((el.x2??0)-(el.x??0))} height={Math.abs((el.y2??0)-(el.y??0))} rx="8" fill="rgba(214,173,58,.08)" stroke="#8fb7e8" strokeWidth="2" onPointerDown={e=>{e.stopPropagation();erase(el.id)}}/>
          if (el.kind==='arrow') return <line key={el.id} x1={el.x} y1={el.y} x2={el.x2} y2={el.y2} stroke="#8fb7e8" strokeWidth="2" markerEnd={`url(#${marker})`} onPointerDown={e=>{e.stopPropagation();erase(el.id)}}/>
          if (el.kind==='text') return <text key={el.id} x={el.x} y={el.y} fill="#dce3ee" fontSize="18" fontFamily="Inter, sans-serif" onPointerDown={e=>{e.stopPropagation();erase(el.id)}}>{el.text}</text>
          return null
        })}
      </svg>
    </div>
    <p className="text-[10px] text-[#374153]">Pen draws freely · Rectangle creates blocks · Arrow connects ideas · Text places labels · Eraser removes an element.</p>
  </div>
}
