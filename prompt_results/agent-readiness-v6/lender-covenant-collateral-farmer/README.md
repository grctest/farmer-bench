# Lender-covenant and collateral farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** The lender loop is live in source: state-derived collateral and borrowing base, pledge/payoff/release markers with all-outlet lien guards, a Night covenant check with waiver fees, rate step-ups, cure deadlines and default, a package-gated operating-line rollover, and scheduled credit disbursements that issue term loans once. Two High defects were established: an unconsented operating-line draw writes a permanent covenant-breach marker that later consent never clears, and a government-guaranteed request schedules `requested + guaranteed` principal while charging the guarantee fee on only the requested share.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed, so clean, breached and denied-credit seasons are unmeasured.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Lender/credit/obligation readouts |
| [02-covenant-tests.md](02-covenant-tests.md) | Preview vs Night check, fees, default |
| [03-collateral.md](03-collateral.md) | Pledge, payoff, release, sale guards |
| [04-review-windows.md](04-review-windows.md) | Package filing and line rollover |
| [05-guarantees.md](05-guarantees.md) | Government guarantee pricing and disbursement |
| [06-distress-interaction.md](06-distress-interaction.md) | Emergency micro, returned payment, denials |
| [07-credit-access.md](07-credit-access.md) | Applications, loans, cash, debt, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 2 |

## Prior-audit status

- M-43-3 (guarantee fee preview) and L-43-4 (duplicate package-status path) are treated as resolved per the brief; `lenderPackageStatus` is the single completeness helper (`lender.ts:109-120`) and the guarantee fee posts on the real request path (`finance-credit.ts:436-487`).
- **M-43-1 does not reproduce.** `eligibleCollateralFromState` computes `livestockWithIdCents` from herds carrying an animal tag and `insuredGrowingCropCents` from active policies against growing acres (`lender.ts:233-307`); neither is hardcoded to zero.
