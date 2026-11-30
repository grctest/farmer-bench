# Stage 1 — Orientation (mineral farmer)

**Stage verdict: Fully functional.** Inventory, daily need, cover, deficiency flags, BCS trend and copper band are visible without implying a diagnosis the engine cannot make.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Mineral status / balance report | `mineralStatus:161`, `mineralBalanceReport:292` (`livestock-nutrition.ts`) | source-verified | pass |
| BCS / trend | `bodyConditionScore:18`, `bcsTrend:44` (`livestock-depth.ts`) | source-verified | pass |
| Welfare/care readouts | `get_welfare_report`, `track_condition` (`animalCareToolEntries:1897`) | source-verified | pass |

## Complete trace

- **Public tools:** `assess_mineral_status`, `get_herd_status`, `get_welfare_report`, `track_condition`; read tool group `w3ReadToolEntries:654`.
- **Registration / availability:** `animalCareToolEntries:1897`, `foundationToolEntries:1021`; `availableToolsForState:715`.
- **Handler → engine:** read handlers compute mineral/BCS projections.
- **Scheduler / Night caller:** `applyMineralTick:109` Night reserve consumption.
- **Persisted state / invariants:** mineral seam, deficiency flags; `assertStateInvariants:115`.
- **Observation / alert:** deficiency/copper/withdrawal readouts.
- **Ledger / NAV:** read-only.
- **Repeatability:** safe.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
