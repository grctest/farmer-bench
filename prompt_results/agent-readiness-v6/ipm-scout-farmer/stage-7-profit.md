# Stage 7 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Trace scouting/treatment costs and avoided pest loss into grade, inventory value, sale cash and NAV; compare threshold discipline with calendar spraying and no treatment.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring reads exposed. | source-verified |
| Reachable | terminal state needs a full run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | pest effects reach yield/grade via persisted state. | source-verified |
| Observable/recoverable | NAV reads available. | source-verified |
| Settled/durable | `scoreFarmRun`, invariants. | source-verified |
| Repeatable/economical | threshold/calendar/control arms source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read.
- **Scheduler/Night caller:** Night pest/suppression passes feed yield.
- **Persisted state/invariants:** unique work/lot ids; `assertStateInvariants`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** cash once per sale; NAV from persisted grade.
- Exact symbols: src/farmbench/engine/agronomy.ts#fieldPestQuality / #createAgronomySystem; src/farmbench/engine/harvest.ts#harvestGrade; src/farmbench/engine/markets.ts#sellSpotLot; src/farmbench/engine/scoring.ts#scoreFarmRun.

## Positive path
A fixed-seed threshold-discipline season yields higher NAV than calendar spraying.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-40-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
