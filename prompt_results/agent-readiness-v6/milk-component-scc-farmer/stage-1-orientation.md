# Stage 1 — Orientation (milk-quality farmer)

**Stage verdict: Fully functional.** Lactation, components, SCC, tank temperature, cooler state, withdrawals and next actions are visible.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Herd/dairy status readable | `get_herd_status` (`foundation.ts:1021`), `manage_dairy action=get_dairy_status` (`animalCareToolEntries:1897`) | source-verified | pass |
| Observation with alerts/deadlines | `buildObservation` `engine/observe.ts:2702` | source-verified | pass |
| SCC/tank fields in health and dairy reads | `dairy-operations.ts#milkSccDiscountFactor:568`, `#dairyTankTick:343` | source-verified | pass |

## Complete trace

- **Public tools / schema:** `get_herd_status`, `manage_dairy action=get_dairy_status`, `get_observation`; provider schemas via `exportToolSchemas:807`.
- **Registration / availability:** `livestockToolEntries` `tools/livestock/livestock.ts:81`, `animalCareToolEntries:1897`, `herdHealthToolEntries` `tools/registry/herd-health.ts:20`; `availableToolsForState:715`.
- **Handler → engine:** read handlers → `buildObservation:2702`.
- **Scheduler / Night caller:** `dairyTankTick:343` per tick; `advanceHerdForTick`.
- **Persisted state / invariants:** herd dairy seams; `assertStateInvariants:115`, `assertLivestock`.
- **Observation / alert:** withdrawal/temperature readouts.
- **Ledger / NAV:** read-only.
- **Repeatability:** safe.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
