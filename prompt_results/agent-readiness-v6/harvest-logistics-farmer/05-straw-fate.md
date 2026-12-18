# Stage 5 — Straw fate

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

**Stage verdict: Not functional as residue/nutrient accounting.** The action is exposed, reachable and executed as a persisted field label, and the label is displayed. Nothing consumes it: no residue, nutrient, erosion, bale or grazing path reads it. It is an advisory seam, not an implemented loop.

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified + committed-artifact | `harvestLogisticsToolEntries`; `docs/reference/tools/field-work-17.json` | `fate` and `field_id` are exported. |
| Reachable | Pass | source-verified | `setStrawFate` | Phase `M/A/E`, any field, any time; no stand or harvest prerequisite. |
| Executed | Pass | source-verified | `setStrawFate`; tool fate validation | Writes `field.strawFate`. |
| Effective | **Fail** | source-verified | grep for `strawFate` over `src/farmbench` returns only `state/field-state.ts` (declaration), `engine/harvest-logistics.ts` (writer), `engine/observe-views.ts` (display). | No residue, nutrient, erosion, bale or graze caller. `bale_straw` work orders do not read it. |
| Observable / recoverable | Partial | source-verified | `observe-views.ts` field record `strawFate` | Shown in field observation; no alert, no way to clear it, no status explanation of what it will do. |
| Settled / durable | Fail (none applicable) | source-verified | `assertHarvestLogisticsState` | Persists in canonical state; no ledger/NAV posting. No invariant validates the union value on a loaded state. |
| Repeatable / economical | Fail | source-verified | `setStrawFate` | Free, instant, overwritable; carries no economic consequence, so there is nothing to repeat or optimize. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | `manage_harvest` action `straw`: `field_id` (or `fieldId`) and `fate` (`bale`/`chop`/`graze`), plus `action`/`verb`. |
| Registration / availability predicate | `harvestLogisticsToolEntries`, order 115.1, domain `field_work`, phase `M/A/E`, no predicate. |
| Handler | `harvestLogisticsToolEntries` validates `fate` and calls `setStrawFate(state, fieldId, fate)`. |
| Engine mutation | Maps `state.fields` and sets `strawFate` on the matching field. |
| Scheduler / Night caller | None. No Night pass or scheduler read. |
| Persisted state and invariants | `src/farmbench/engine/state/field-state.ts#FieldState.strawFate?: 'bale' \| 'chop' \| 'graze'`. No invariant checks it (HLF-12). |
| Observation / alert | `src/farmbench/engine/observe-views.ts` copies it into the field record when defined. No alert, no enabling tool, no projected effect. |
| Ledger / NAV settlement | None. No cash, inventory, residue or NAV change. |
| Exact source symbols | `setStrawFate`, `FieldState.strawFate`, `harvestLogisticsToolEntries`. |
| Evidence class | source-verified; schema committed-artifact. |

## Re-derived prior status

The prompt's notes list **V33-03** as still open (High): "straw fate is reachable but persisted and unconsumed (display only)". Re-derived from current source, that status holds exactly: the only three references are the declaration, the writer and the display projection. There is no bale-work-order caller, no grazing caller, no residue credit and no erosion effect. Recorded as **HLF-03** (with the persistence-validation gap as **HLF-12**) in [findings-and-fixes.md](findings-and-fixes.md).

The action is harmless but misleading: a status read shows `strawFates` as if a management decision had been recorded, while the harvested field's residue and nutrient settlement are identical for `bale`, `chop` and `graze`.
