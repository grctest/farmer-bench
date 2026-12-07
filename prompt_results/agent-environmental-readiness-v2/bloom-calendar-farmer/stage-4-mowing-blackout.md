# Stage 4 — Mowing blackout

Does mowing a field that is in bloom actually black out nectar and reduce honey gain, or is it cosmetic?

Verdict: **Partially functional.** The blackout is real for forage/pasture cuts, but a blooming cash crop that is mowed or harvested does not stamp it. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | Forage cut via `beginForageCut` / `manage_pasture`; harvest via `harvest_field`. |
| Registration/availability | Reachable | `src/farmbench/tools/registry/field-work.ts:1642-1643`, `src/farmbench/engine/forage.ts:548-549`. |
| Handler | Live | `bloomBonusForField` cut branch (`src/farmbench/engine/apiary-quality.ts:860-871`). |
| Engine mutation | Live | `nectarMultiplier = FORAGE_DEARTH_FLOOR` (0.3) feeds `bloomMultiplier` (`src/farmbench/engine/bees.ts:1187-1190`) → `nectarFlow` (`:1213-1223`) and dearth health (`:1192-1196`, `:1236-1246`). |
| Scheduler/Night caller | Live | Nightly apiary tick. |
| Persisted state/invariants | Live | `lastForageCutYearIndex` / `lastForageCutDay` on `FieldState` (`src/farmbench/engine/state/field-state.ts:139-140`). |
| Observation/alert | Live | `cutBlackoutUntilDay` and `enablingTool: harvest_field` (`src/farmbench/engine/observe-views.ts:509-534`). |
| Ledger/NAV | Indirect | Lower honey → lower harvest value. |

## Per-stage trace

- `bloomBonusForField` returns `{ nectarMultiplier: 0.3, blooming: false, note: 'flower strip mown with the forage: dearth rations until regrowth' }` when `0 <= clockOrdinal - cutOrdinal <= 45` (`src/farmbench/engine/apiary-quality.ts:860-871`).
- The nightly bee system passes the field's last cut ordinal into that function (`src/farmbench/engine/bees.ts:1178-1186`), multiplies the result into nectar flow (`:1217-1222`), and raises forage dearth when the multiplier is at/below `FORAGE_DEARTH_FLOOR` (`:1192-1196`).
- The counterfactual is observable: without a cut the same field can return 1.25 (bloom) instead of 0.3, a 4.17× nectar swing.

## Gaps

- `lastForageCutDay` is written only by the forage/pasture cut paths (`src/farmbench/engine/forage.ts:548-549`, `src/farmbench/tools/registry/field-work.ts:1642-1643`). Mowing or harvesting a blooming cash crop never writes it, so the blackout cannot fire for that case. See [F33-02](findings-and-fixes.md).
- The 45-day window is a flat constant; it does not vary by crop regrowth rate.
