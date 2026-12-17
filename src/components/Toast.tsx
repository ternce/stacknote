import { useApp } from '../store'

export function ToastContainer() {
  const { toasts, removeToast } = useApp()

  return (
    <div className="fixed bottom-20 right-6 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border shadow-xl text-[12px] font-medium pointer-events-auto animate-in fade-in slide-in-from-right-4 duration-200 ${
            t.type === 'error'
              ? 'bg-red-950/90 border-red-500/30 text-red-300'
              : 'bg-[#101621] border-[rgba(255,255,255,0.1)] text-[#dce3ee]'
          }`}
          style={{ backdropFilter: 'blur(12px)' }}
        >
          <span className={t.type === 'error' ? 'text-red-400' : 'text-emerald-400'}>
            {t.type === 'error' ? '✕' : '✓'}
          </span>
          {t.message}
          <button
            onClick={() => removeToast(t.id)}
            className="ml-2 text-[#566276] hover:text-[#6f7b8e] transition-colors"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
