# Stage 4: calving

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Dystocia risk | manage_livestock action=assist_birth | registry-livestock-husbandry.ts:758 | `dystociaAtCalving` -> `damSideDystociaRisk` + sire risk | `livestock-tick.ts` calls `dystociaAtCalving` | calf loss/dam health | assist-window alerts | vet fee via ledger | livestock-husbandry.ts:593, care.ts:630 | source-verified |
| Assist methods and window | manage_livestock assist_birth methods jack\|vet\|section | Handler checks `daysBred >= window.gestationDays - 7` | Fee posting derives cash from fresh ledger | n/a | birth record | window code on early call | n/a | registry-livestock-husbandry.ts:776 | source-verified |
| Unassisted calving | Night tick | Same persisted risk inputs | `advanceHerdGestation` rolls dystocia | Night | newborn record | alerts | n/a | livestock-breeding.ts, livestock-tick.ts | source-verified |

## Complete source trace

Sire/dam dystocia inputs are persisted on the breeding seam and read by the same `dystociaAtCalving` helper on both the assisted tool path and the Night tick, so unassisted births use the same risk. `damSideDystociaRisk` is live in care.ts and livestock-tick.ts. The final-week assist window is checked at `window.gestationDays - 7`, and vet fees derive cash from the freshly posted ledger so the next tick's cash invariant holds (`lat.md/livestock-systems.md:71`).

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
