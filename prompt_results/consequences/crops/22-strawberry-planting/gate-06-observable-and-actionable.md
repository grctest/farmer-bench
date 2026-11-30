# Gate 6 — Observable and actionable (strawberry)

Overdue care, windows, provisional status and enabling tools are disclosed before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_perennial_profiles` discloses the provisional issue pre-commitment; `get_perennial_status` surfaces block state | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | `careWindowData` attaches `expectedWindow`, `windowOpen`, `nextOpenDay` to care successes and rejections | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData` |
| Handler | `perennialBlockAlerts` emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` with lateness text | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Engine mutation | Lateness via `daysPastWindow`; severity `high` when prune `late > 30`, `medium`/`low` otherwise | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Scheduler/Night caller | Alerts flow into Night observation via `observe-views`; `buildObservation` carries them to the agent | `src/farmbench/engine/observe-views.ts#perennialBlockAlerts`, `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | Alerts derive from live stamps each tick, so a worked block stops alerting the same year | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Observation/alert | Each alert names cause, affected block id, window, `nextOpenDay`/`nextOpenYearIndex` and `enablingTool` (`prune_perennial_block` / `thin_perennial_fruit`) | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | `perennialBlockView.nextTool` points at the next needed action (prune -> thin -> harvest) | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` |
| Buyer/disposal gate | Harvest data echoes `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`; sale data re-discloses them | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot` |
| Ledger/NAV settlement | Owner-hour disclosure (`ownerHourGate`, worked/requested hours, `end_day` as enabling tool) precedes paid care | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate` |

MISSING — no alert exists for skipped harvest, frost exposure, disease or stand decline,
because no such state exists (gaps F-C1/F-C2); the agent is therefore never warned about
the one omission (skipped harvest) that carries no penalty.

Verdict: **Fully functional** (for all implemented mechanics; missing-mechanic observability is charged to gates 4/7/8)

Evidence class: source-verified
