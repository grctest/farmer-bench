# Stage 5 — Straw fate (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

`setStrawFate` persists `bale`/`chop`/`graze` per field, but no residue, nutrient, erosion or work-order consumer exists (V33-03, Medium).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `manage_harvest action=straw` (M/A/E) | `registry/harvest-logistics.ts:101` | source-verified |
| Fate persistence | `harvest-logistics.ts#setStrawFate:207-224`; `field-state.ts#FieldState:55` | source-verified |
| Reads only | `observe-views.ts:1701`; `registry/harvest-logistics.ts:117-121` | source-verified |
| Residue helper (fate-blind) | `crop-completion.ts#residueKgHaForHarvest:487,1356` | source-verified |

## Complete trace

- **Public tool/action & schema:** `straw` action with fate enum, M/A/E.
- **Registration & availability:** `harvest-logistics.ts#harvestLogisticsToolEntries`.
- **Handler:** validates fate and writes `field.strawFate`.
- **Engine mutation:** field record only.
- **Scheduler/Night caller:** none — no bale/grazing work-order consumer.
- **Persisted state/invariants:** fate persists; unsupported fate rejected.
- **Observation/alert:** fate shown in observation/status.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `harvest-logistics.ts#setStrawFate`, `crop-completion.ts#residueKgHaForHarvest`, `observe-views.ts:1701`.

**Finding:** V33-03 (Medium) — thread fate into residue/nutrient accounting or mark advisoryOnly; residue claims are currently seams.
