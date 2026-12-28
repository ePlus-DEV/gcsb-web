"use client"

import { useEffect, useState } from "react"
import { getWebsiteLocale, type WebsiteLocale } from "@/lib/website-i18n"
import { seasonCopy } from "./season-copy"
import { Calendar } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SeasonCatalog } from "./season-selection"

type Props = { catalog: SeasonCatalog; value: string; onChange: (id: string) => void; waitingHint?: string }

export function SeasonPicker({ catalog, value, onChange, waitingHint }: Props) {
  const [locale, setLocale] = useState<WebsiteLocale>("en")
  useEffect(() => {
    const root = document.documentElement
    const sync = () => setLocale(getWebsiteLocale(root.dataset.locale || root.lang))
    const observer = new MutationObserver(sync)
    observer.observe(root, { attributes: true, attributeFilter: ["lang", "data-locale"] })
    sync()
    return () => observer.disconnect()
  }, [])
  const copy = seasonCopy[locale]
  const { options, defaultId } = catalog
  const current = options.find(s => s.id === (value || defaultId))
  if (!options.length) return <small role="status">{copy.empty}</small>
  const ended = current?.status === "ended"
  const showOpen = options.length > 1 && current?.status === "active" && current.id === defaultId
  const waiting = ended && current?.id === defaultId && !options.some(s => s.status === "active")
  const name = current?.name.replace(/^Google Skills Arcade /, "Arcade ") ?? ""
  return <div className="arcade-season-controls" translate="no">
    {options.length > 1 && <Select value={value || "__auto"} onValueChange={id => onChange(id === "__auto" ? "" : id)}>
      <SelectTrigger aria-label={copy.label} style={{ width: "auto", maxWidth: "100%", gap: 8 }}>
        <Calendar size={16} />
        <SelectValue>{value ? current?.name : copy.auto + " · " + defaultId}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__auto">{copy.auto} · {defaultId}</SelectItem>
        {options.map(s => <SelectItem key={s.id} value={s.id}>
          {s.name} · {s.status === "ended" ? copy.ended : s.status === "active" ? copy.current : copy.paused}
        </SelectItem>)}
      </SelectContent>
    </Select>}
    {(ended || showOpen) && <div role="status" className="arcade-season-notice">
      <Calendar size={18} aria-hidden="true" />
      <div>
        <strong>{(ended ? copy.title : copy.open).replace("{name}", name)}</strong>
        {ended && <span>{waiting && waitingHint ? waitingHint : copy.hint}</span>}
      </div>
    </div>}
  </div>
}
