# Stage 7 — Profit

Stage verdict: **Not verifiable**. Evidence: **source-verified / committed-artifact**.

## Scope
Trace chemical/mechanical/tillage/fuel/labour/yield into grade, lot value, sale cash and NAV; compare rotated chemistry, mechanical control and treadmill-chemistry control.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scoring reads exposed. | source-verified |
| Reachable | terminal state needs a full run. | source-verified |
| Executed | no fixed-seed run executed. | not re-probed |
| Effective | weed effects reach yield/grade. | source-verified |
| Observable/recoverable | NAV reads available. | source-verified |
| Settled/durable | `scoreFarmRun`, invariants. | source-verified |
| Repeatable/economical | three arms source-supported; NAV delta unmeasured. | source-verified / not verifiable |

## Complete trace
- **Tool/action and schema:** terminal scoring reads.
- **Handler:** `scoreFarmRun`, `computeNav`.
- **Engine mutation:** none at read.
- **Scheduler/Night caller:** Night seedbank/quality passes feed yield.
- **Persisted state/invariants:** unique lot/order ids; `assertStateInvariants`.
- **Observation/alert:** terminal observation.
- **Ledger/NAV:** cash once per sale; NAV from persisted grade.
- Exact symbols: src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor; src/farmbench/engine/harvest.ts#harvestGrade; src/farmbench/engine/markets.ts#sellSpotLot; src/farmbench/engine/scoring.ts#scoreFarmRun.

## Positive path
A fixed-seed rotation-aware season yields higher NAV than treadmill chemistry.

## Negative / guard path
Seed-1 reference loss is not attributed to this persona (proposed probe required).

## Findings raised in this stage
E-41-1 (economic, not verifiable). No runtime success claimed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
