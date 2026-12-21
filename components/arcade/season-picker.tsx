"use client"

import { CalendarDays } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SeasonCatalog } from "./season-selection"

type Props = { catalog: SeasonCatalog; value: string; onChange: (id: string) => void }

export function SeasonPicker({ catalog, value, onChange }: Props) {
  const { options, defaultId } = catalog
  const current = options.find(s => s.id === (value || defaultId))
  if (!options.length) return <small role="status">No season available for lookup.</small>
  return <>
    {options.length > 1 && <Select value={value || "__auto"} onValueChange={id => onChange(id === "__auto" ? "" : id)}>
      <SelectTrigger aria-label="Arcade season" style={{ width: "auto", maxWidth: "100%", gap: 8 }}>
        <CalendarDays size={16} />
        <SelectValue>{value ? current?.name : "Auto · " + defaultId}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__auto">Automatic · {defaultId}</SelectItem>
        {options.map(s => <SelectItem key={s.id} value={s.id}>
          {s.name} · {s.status === "ended" ? "Ended" : s.status === "active" ? "Current" : "Paused"}
        </SelectItem>)}
      </SelectContent>
    </Select>}
    {current?.status === "ended" && <small role="status">{current.name} ended. Scores are still available.</small>}
  </>
}
