# Stage 1 — Risk accrual

**Verdict:** Fully functional. Injury probability and wellbeing are derived from seeded fatigue, sleep debt, health, overload and night work, applied in the night pass — not from a caller label.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Injury probability from state | `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability:201` | source-verified | pass |
| Wellbeing advance | `wellbeing-system.ts#advanceOwnerWellbeing:73` | source-verified | pass |
| Named night roll seam | `src/farmbench/engine/labor-system.ts#rollOwnerInjury:338` (`:348` probability, seeded draw `:362`) | source-verified | pass |
| Night caller | `labor-system.ts#advanceOwnerWellbeingTick:386`, injury roll `:444-459` | source-verified | pass |

## Complete trace

- **Exposed:** owner status read tools (`get_owner_status`) provider-visible with banded wellbeing, not raw hidden truth.
- **Reachable:** requires a wellbeing seam; a rested no-op owner never rolls (`labor-system.ts:442-448`).
- **Executed:** `uniform(seed,'labor',day,...)` decides the injury; severity/recovery days come from the seam band.
- **Effective:** owner hours fall via `ownerWorkOutcome` using lifecycle/work injury state (`labor.ts:573`, `labor-system.ts:397,416`).
- **Observable/recoverable:** banded status and notices disclose fatigue/injury; enabling tools named.
- **Settled/durable:** injury seam persists; recovery days decrement nightly.
- **Repeatable/economical:** deterministic under fixed seed; economic payback not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `advanceOwnerWellbeingTick`, `rollOwnerInjury`, `requiredHiredCoverageShare` (0 callers), `ownerWorkOutcome`. Historical stage analysis above is retained.
