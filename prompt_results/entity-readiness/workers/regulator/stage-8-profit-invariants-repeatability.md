# Stage 8 - Profit, invariants and repeatability

Question: reconcile a fixed-seed year of regulator interactions through price/term changes and reputation movement, repeat a second season to prove standing persists, and report technical support and economics separately.

## Verdict

**Technical support: Partially functional** (blocked by REG-04 at the filing interaction). **Economic result: Not verifiable from source alone.** No runtime was authorized, so no seed-level profit claim is made.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Regulator enters NAV | None: `reputation.ts` header line 7 ("Nothing here is valued into NAV"); no regulator bucket in `scoring.ts#environmentalQualityBreakdown` | source-verified | Deliberately excluded |
| Regulator cash effect | Inspection fines post to `fines`/`cash` via `payOrAccrue` (`compliance-night.ts:66-82`); filing penalties the same (`compliance.ts:399-434`) | source-verified | Real debit |
| Regulator price/term effect | `buyer-standing.ts#regulatorComplianceFactor`, ±1.25% bounded, applied once per `getBuyerStanding` |
| Persistence across the tick | `FarmState.reputation` is ordinary state spread into each new state; no reset in `tick.ts`, `clock.ts`, `facade.ts` or `finance-system.ts` (grep-verified) | source-verified | Pass |
| Persistence across the year boundary | Same: no year-boundary reset of `reputation` anywhere in source | source-verified | Pass |
| Persistence across a second season | A new season restores/starts from state; nothing clears counterparties | source-verified | Pass (structural) |
| Invariant coverage of the score | `invariants-community.ts#assertReputation` lines 195-228 | source-verified | Pass for score/defaults/violations/dates |
| Invariant coverage of `violationMarks` | None | source-verified | **Fail - REG-07** |
| Determinism | `adjustReputation` uses no RNG or wall clock; inspection draw is seed/stream/day/phase-addressed (`compliance-night.ts:47-58`) | source-verified | Pass |
| Second-cycle guard paths | Filing sweep markers (`compliance_penalized:`, `missing:`), `mmp_penalized:<year>`, `compliance_audited:<year>` make repeats idempotent | source-verified | Pass |
| Fixed-seed 365-day run reaches terminal state | Cannot be established without executing the harness | not re-probed | Not verified |

## Trace

A regulator-touching year reconciles as: breaches persist violations -> Night inspection fines (cash to `fines`) and regulator hits -> `getBuyerStanding` multiplies every sale by the compliance factor -> the score is carried in state and observed. Each money movement is a balanced ledger entry (`fines` debit / `cash` credit) and each reputation movement is a bounded integer write, so no path mints cash or NAV. Standing is not part of NAV, so the regulator changes the *realized sale prices* rather than a balance-sheet bucket.

Repeatability is structural: the score lives in `state.reputation` with no reset at phase, year or season creation, and every repeated charge is guarded by a persisted marker or the per-day violation mark. A second season starts from the carried score rather than 50, so a docked regulator standing persists - but with no positive path it can only ratchet down (REG-06).

Economics are necessarily unproven here: the priced channel is at most ±1.25%, the fine debits depend on seeded inspection draws, and the filing interaction is currently unreachable at the boundary. A fixed-seed dispatcher run would be required to state a realized NAV effect.

## Findings

- **REG-07 (Low)** - unvalidated persisted `violationMarks`.
- **REG-06 (Medium)** - no recovery path for standing.
See [findings-and-fixes.md](./findings-and-fixes.md).
