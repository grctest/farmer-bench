# Collateral → lien → rating → solvency seam — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — pledge value is asset-derived, lien guard is widely wired and rating defaults persist; distress fee and released-collateral value are not post-once/cleaned-up. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: a real machine/lot asset, an operating line, lender consent path; pledge, attempt sale, trigger a covenant default, then drive negative cash to distress. Horizon 365 days. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/lender.ts#lienSaleGuard:663` (called from 15+ sale outlets), `engine/credit.ts#pledgedCollateralValueCents:738`, `#applyCreditRatingEvent:461`, `#applyOverdraftDistress:529`, `engine/scoring.ts#computeNav:757`, `tools/registry/finance-credit.ts` (`pledge_collateral:678`, `release_lien:768`, aliases `:1183,:1195`). Night caller `engine/finance/lending-night.ts:163-179`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| CLN-01 | High | `applyOverdraftDistress` re-posts the 10,000¢ fee on every distressed night with no once-only marker |
| CLN-02 | Medium | `release_lien` leaves `collateral_value:<id>` in funds, so released assets keep inflating borrowing-base headroom |
| CLN-03 | Low | `pledgedCollateralValueCents` sums any `collateral_value:` key without re-checking pledge state |

## Now-fixed items

Asset-derived pledge value with caller value ignored, lien guard at every current sale outlet including aliases, persisted rating event, covenant/NAV debt basis and solvency gate all reproduce as implemented.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-pledge-authority.md](stage-01-pledge-authority.md) | PASS |
| 2 | [stage-02-sale-gate.md](stage-02-sale-gate.md) | PASS |
| 3 | [stage-03-rating-event.md](stage-03-rating-event.md) | PASS |
| 4 | [stage-04-borrowing-base.md](stage-04-borrowing-base.md) | PARTIAL — CLN-02/CLN-03 |
| 5 | [stage-05-solvency.md](stage-05-solvency.md) | PARTIAL — CLN-01 |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** CLN-01 remains High/OPEN; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): CLN-01.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
