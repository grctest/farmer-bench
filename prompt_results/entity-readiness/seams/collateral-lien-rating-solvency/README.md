# Collateral -> lien -> rating -> solvency seam audit

Prompt: `prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`

Seam: a pledged asset blocks every sale, a default rating event changes
borrowing capacity, and an overdraft distress path decides solvency.

- Fixed evidence setup: seed **42**, current ruleset, opening scenario
  "standard diversified farm", horizon **365 days**.
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised).
- Evidence classes: **source-verified** only; **historical** where a prior
  caveat is re-checked.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** Pledge value is asset-derived
  (`resolveCollateralValueCents`), the lien guard is called by the major
  grain/equipment/structure/energy outlets and returns the release
  requirement, and the overdraft distress path posts one balanced year-marked
  fee with a rating downgrade. But two lot-disposal outlets (`deliver_to_coop`,
  `donate`) never call the guard, the operating-line draw ignores the credit
  rating, and the lender standing band gives C and D the same terms as A/B.
- **Economic result: Exposed.** Pledged grain can be converted to cash (co-op
  delivery) without a lien release, and a downgraded farm keeps its full draw
  ceiling and rate terms. Not quantified at runtime.

## Index

| Document | Section-3 stage |
|---|---|
| [stage-1-pledge-authority.md](stage-1-pledge-authority.md) | 1. Pledge authority |
| [stage-2-sale-gate.md](stage-2-sale-gate.md) | 2. Sale gate |
| [stage-3-rating-event.md](stage-3-rating-event.md) | 3. Rating event |
| [stage-4-borrowing-base.md](stage-4-borrowing-base.md) | 4. Borrowing base |
| [stage-5-solvency.md](stage-5-solvency.md) | 5. Solvency |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 1 - Medium 2 - Low 1. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Pledge authority | pass | pass | pass | pass | pass | pass | functional |
| 2 Sale gate | pass | pass | **fail** | partial | pass | pass | partially functional |
| 3 Rating event | pass | pass | pass | pass | pass | pass | functional |
| 4 Borrowing base | pass | pass | pass | **fail** | pass | pass | partially functional |
| 5 Solvency | pass | pass | pass | pass | pass | pass | functional (Low drift) |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Collateral advance | 60% | `credit.ts:830-833` | yes |
| Pledge value | asset-derived, caller value ignored | `lender.ts:710-746`, `finance-credit.ts:784-884` | yes |
| Sale guard | `SALE_REQUIRES_LIEN_RELEASE` + next tool | `lender.ts:846-873` | yes |
| Rating ladder | A/B/C/D, damaging events step down | `credit.ts:478-540` | yes |
| Credit product gate | rating D -> `NO_NEW_CREDIT` | `credit.ts:651-680` | yes |
| Operating-line draw | no rating read | `finance.ts:273-311`, `tools/registry/finance.ts:363-470` | **no** (F2) |
| Standing band | C/D -> `STABLE` (same terms as A/B) | `lender.ts:1264-1276`, `:361-371` | **no** (F3) |
| Overdraft distress | 3 consecutive days, 10,000c fee once per year | `credit.ts:442-449`, `:579-649` | yes |
