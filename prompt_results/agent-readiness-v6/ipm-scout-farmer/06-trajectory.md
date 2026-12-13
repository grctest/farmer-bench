# Stage 6 - Trajectory

**Verdict: Live resistance state is effective and multi-season; the projection helper is documented as hypothetical and has no caller.**

`fieldMoaResistance` recomputes peak per-mode resistance from completed field work in completion order: prior years are folded first (resetting the same-mode streak at each year boundary), then the current year. Each pass applies under-dose, same-mode streak and tank-mix increments; mechanical weed passes relieve pressure. The result feeds both the booking gate and the scouting advice through `sprayResistanceDecision`. `projectResistanceTrajectory` is exported but uncalled; `lat.md/precision-agronomy.md:53` already documents it as "a hypothetical multi-season calculator, not a source of settled state".

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | resistance in `scout_field` and observation | `sprayResistanceDecision` (`field-work-resistance.ts:36-39`), `fieldMoaResistance` (`agronomy.ts:620`) | source-verified |
| Exposed | projection (not exposed to agents) | `projectResistanceTrajectory` (`pests.ts:1192`) - no registry entry | source-verified |
| Executed | rebuild from work orders | `priorYearSpraysByMode` (`agronomy.ts:520-...)` + current-year loop (`:629-706`) | source-verified |
| Effective | same-mode streak resets at year boundary | `:637-641`, separate current-year `streak` (`:682-706`) | source-verified |
| Effective | under-dose and tank-mix increments | `resistanceFactorAfterSpray` (`application-constraints.ts:1805-1826`), `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` | source-verified |
| Effective | gate threshold | `SPRAY_RESISTANCE_GATE = 0.9` (`field-work-resistance.ts:28`) |
| Effective | mechanical relief | `MECHANICAL_RESISTANCE_RELIEF_PER_PASS` (`agronomy.ts:642-653`, `:706-714`) | source-verified |
| Effective | multi-season persistence | prior years read from persisted completed work orders (`:620-628`) | source-verified |
| Observable | `resistance`, `resistanceLimit`, visible pressure | `scout_field` data (`field-work.ts:952-960`) | source-verified |
| Repeatable | deterministic recomputation | sorted by `lastProgressTick` (`:690-696`) | source-verified |
| Runtime | a season of passes | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Resistance is derived, not caller-written | `fieldMoaResistance(workOrders, fieldId)` | source-verified |
| Projection has no live caller | `grep projectResistanceTrajectory src/` → definition only | source-verified |
| Projection is documented as hypothetical | `lat.md/precision-agronomy.md:53` | source-verified |
| Gate and advice share one decision | `sprayResistanceDecision` used by both (`field-work-resistance.ts:36-39`, `:262-269`; `field-work.ts:958-960`) | source-verified |

## Gaps

- No open finding. The uncalled projection is documented design; the live trajectory is `fieldMoaResistance`.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
