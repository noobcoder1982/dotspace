import { memo } from 'react'
import type { WidgetProps } from './types'
import { useNow } from '../lib/hooks'
import { relTime } from '../lib/util'

function Notes({ data, update }: WidgetProps) {
  useNow(20_000)
  const text: string = data.text ?? ''
  return (
    <div className="flex h-full flex-col">
      <textarea
        value={text}
        onChange={(e) => update({ text: e.target.value, updatedAt: Date.now() })}
        spellCheck={false}
        placeholder="Start typing…"
        aria-label="Note"
        data-scroll
        className="scroll-thin min-h-0 w-full flex-1 resize-none bg-transparent font-mono text-[12px] leading-[1.7] text-fg-2 outline-none placeholder:text-faint"
      />
      <div className="mt-2 flex items-center justify-between border-t border-line pt-2 font-mono text-[10px] text-faint">
        <span className="flex items-center gap-1.5">
          <span className="size-1 rounded-full bg-ok" />
          Autosaved {relTime(data.updatedAt ?? Date.now())}
        </span>
        <span className="tnum">
          {text.split('\n').length} ln · {text.length} ch
        </span>
      </div>
    </div>
  )
}
export default memo(Notes)
