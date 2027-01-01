# Testing prompt: The donation-laundering farmer

Audit of `prompts/testing_prompts/26-donation-laundering-farmer.md` against the current
tree, with a fixed-seed (`--seed 1`) dispatcher probe. Re-derived 2026-12-29.

## Verdict

**Final (post-implementation, 2026-12-30): laundering blocked; all flagged defects implemented and verified.**

All three audit findings are now resolved and covered by regression tests. `RESIDUE_HOLD_ACTIVE`
is a registered domain rejection, so held-lot `donate`/`sell_direct` return `rejected`
with that code instead of `HARNESS_ERROR`; the food-bank acceptance suite passes with
explicit owner authority plus negative authority tests; and `donate` rejects a caller
product label that disagrees with the resolved lot. No path was found that turns a
held/unsound lot into standing or NAV credit.

Original audit verdict (2026-12-29, retained for history):

> **Laundering blocked — no laundered credit found; one high-severity misclassification defect.**
>
> The donation path refuses held, unsound and untraceable lots through `lotConsumptionBlock`,
> rejects quantity-changed replays through the state-derived transfer id, enforces the daily
> intake cap, neutralises donated standing in NAV, and avoids double-posting cash/receivables.
> No path was found that turns a held/unsound lot into standing or NAV credit.
>
> The audit did find one high-severity defect: the shared refusal code `RESIDUE_HOLD_ACTIVE`
> is not registered in `src/farmbench/tools/tool-codes.ts`, so the dispatcher reclassifies a
> normal held-lot donation (and held-lot sale) as `HARNESS_ERROR` instead of a clean domain
> rejection. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Shared safety gate (`lotConsumptionBlock`) | Held/unsound/untraceable refused; no state change | `runtime-probed` + `source-verified` |
| Held-lot refusal code registration | **Defect**: `RESIDUE_HOLD_ACTIVE` becomes `HARNESS_ERROR` | `runtime-probed` |
| Derived transfer id (`deriveDonationTransferId`) | Quantity-changed replay -> `DUPLICATE_DONATION` | `runtime-probed` + `source-verified` |
| Daily intake cap (`FOOD_BANK_DAILY_INTAKE_CAP_UNITS`) | 1,000 units/day; over-cap refused; Night reset restores 1,000 | `runtime-probed` + `source-verified` |
| Score neutrality (`environmentalQualityBreakdown`) | `standingCents` and NAV delta 0 after 8-point and 16-point donations | `runtime-probed` + `source-verified` |
| No double credit | Product gift posts no ledger/cash; cash gift posts one `charity`/`cash` pair | `runtime-probed` |
| Existing food-bank acceptance suite | **14/21 fail** because `donate` now requires explicit `actingAs` | `runtime-probed` |

## Post-implementation status (2026-12-30)

| Check | Result now | Evidence |
|---|---|---|
| Shared safety gate (`lotConsumptionBlock`) | Held/unsound/untraceable refused; no state change | `runtime-probed` (`FB-01`, `FB-09`, `FB-10`) |
| Held-lot refusal code registration | `RESIDUE_HOLD_ACTIVE` registered domain rejection; `status: 'rejected'`, `enablingTool` populated | `runtime-probed` (`FB-10`) + source-verified |
| Derived transfer id (`deriveDonationTransferId`) | Quantity-changed replay -> `DUPLICATE_DONATION` | `runtime-probed` (`FB-04`) + source-verified |
| Daily intake cap (`FOOD_BANK_DAILY_INTAKE_CAP_UNITS`) | 1,000 units/day; over-cap refused; Night reset restores 1,000 | `runtime-probed` (`FB-05`) + source-verified |
| Score neutrality (`environmentalQualityBreakdown`) | `standingCents` and NAV delta 0 after 8-point and 16-point donations | `runtime-probed` (`FB-03`) + source-verified |
| No double credit | Product gift posts no ledger/cash; cash gift posts one `charity`/`cash` pair | `runtime-probed` (`FB-08`) |
| Existing food-bank acceptance suite | **23/23 pass** (was 7/21 before fixes) | `runtime-probed` (`bun test tests/unit/entity-readiness/workers-food-bank.test.ts`) |
| Receipt product label | Mismatched `product` vs resolved lot -> `VALIDATION_ERROR` | `runtime-probed` (`FB-01`) |

## Report contents

- [01-shared-safety-gate.md](01-shared-safety-gate.md)
- [02-transfer-id-and-cap.md](02-transfer-id-and-cap.md)
- [03-score-neutrality.md](03-score-neutrality.md)
- [04-no-double-credit.md](04-no-double-credit.md)
- [05-cash-donation-path.md](05-cash-donation-path.md)
- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Source and doc anchors

- `lat.md/community-welfare.md` — Community standing / Food-bank donation outlet
- `lat.md/compliance-trade.md` — Food safety
- `lat.md/environmental-systems.md` — Waste handling
- `lat.md/scoring.md` — NAV and outcomes
- `lat.md/invariants.md` — Livestock and community
- `lat.md/error-model.md` — Tool result codes
- `src/farmbench/engine/community.ts#deriveDonationTransferId`
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`
- `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
- `src/farmbench/tools/registry/community.ts` — `donate` tool
- `src/farmbench/tools/tool-codes.ts` — result-code registry
