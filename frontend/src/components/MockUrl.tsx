import { mockUrl } from '../api/client'
import CopyButton from './CopyButton'

export default function MockUrl({ slug }: { slug: string }) {
  const url = mockUrl(slug)
  return (
    <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 pr-1.5 pl-3">
      <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-400">ANY</span>
      <code className="min-w-0 flex-1 truncate font-mono text-xs text-sky-300" title={url}>
        {url}
      </code>
      <CopyButton text={url} />
    </div>
  )
}
