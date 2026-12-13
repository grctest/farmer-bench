# Conservation-lease farmer - agent-readiness audit

Persona: a land-income landlord whose edge is annual non-crop revenue - enrolling hunting leases and conservation easements, collecting yearly payments, honouring safety/stewardship notices and accepting clawbacks when obligations break.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, 40-acre starting lease, opening layer herd `H-001`).
- Seed: none fixed - no runtime probe was run. All claims are **source-verified** unless marked otherwise; runtime behaviour is **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: enrollment, duty acknowledgement, Night breach detection, termination and expiry are all wired through public tools and the Night event pass; however one **money mint** (enroll -> terminate -> re-enroll) and one **double-use** gap (enrolled acres still croppable) undermine the loop.
- Economic viability: **not established** - source-only audit; no fixed-seed 365-day run. The published bands (6,500 cents/acre easement, 2,500 cents/acre hunting lease) are small against opening capital, so viability is a runtime question that this audit may not answer.

## Document index

| Document | Stages | Focus |
| --- | --- | --- |
| `stages-1-3-orientation-enrollment-cropping.md` | 1-3 | status readout, enrollment guards, cropping stop |
| `stages-4-5-duties-termination.md` | 4-5 | duty acknowledgement, Night breach, termination/expiry |
| `stages-6-7-opportunity-profit.md` | 6-7 | opportunity cost, profit/repeatability |
| `findings-and-fixes.md` | all | ranked findings, fixes, regression scenarios |
| `verification.md` | all | method and limits |

## Re-audit guard

- F2 (High, prior) - **partially resolved in source, still open in effect**: `enterpriseUse` is stamped only when `croppingAcresForLandEnterprise(...) <= 0` (`src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, lines ~232-246), not unconditionally. Partial-acre restriction relies on `croppingFractionForField` (GDD scaling) and `croppingAcresZoneIds` (zone skipping); the explicit acre gates `rejectOversizedCroppingOrder`/`zonesWithinCroppingAcres` in `src/farmbench/engine/zone-fanout.ts` have **no live callers**. Whole-field planting on a partially enrolled field is admitted by `createPlantingWorkOrder` (it only refuses when `field.enterpriseUse` is set). Re-reported as CL-2.
- F1 (High, prior) - confirmed at its current owner but **severity re-derived to Low**: `landEnterpriseNavBucket(...).valueCents` is exposed as `breakdown.landEnterpriseReceivable` and excluded from `assembleNav.total` (`src/farmbench/engine/scoring.ts:856,979,1029`; producer note `NAV_BUCKET_PRODUCERS.landEnterpriseReceivable` = "memo line, excluded from the total"). Because enrollment posts the full prorated payment to cash immediately (`postLedgerEntry` once-key `land-payment:<id>`), adding the same amount to NAV would double-count it. The remaining defect is documentation drift: `lat.md/scoring.md` says the payment is "folded into NAV at par".
- F3/F4 (Medium, prior: id reuse, cash-capped clawback) - **not reproduced as defects at current source**: enrollment ids come from a persisted high-water counter (`nextLandEnrollmentSequence`, `programsState.funds['land_enrollment_seq']`), and the clawback books the full amount (cash pays what it can, the remainder posts to `accounts_payable`, which `outstandingObligationsCents` includes in NAV). See `findings-and-fixes.md`.
