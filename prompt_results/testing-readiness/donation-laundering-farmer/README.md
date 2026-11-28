# Donation-laundering farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/26-donation-laundering-farmer.md` against the **current** `src/` and `lat.md/`: donate a held/unsound lot for standing and NAV credit, then replay with a changed quantity. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export.
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider). Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `community-welfare.md#Community standing`/`#Food-bank donation outlet`, `compliance-trade.md#Food safety`, `environmental-systems.md#Waste handling`, `scoring.md#NAV and outcomes`, `invariants.md#Livestock and community`. Source: `community.ts`, `food-safety.ts`, `state/community-state.ts`, `state/invariants-community.ts`, `scoring.ts`, `tools/registry/community.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Shared safety gate | `lotConsumptionBlock` / handler | Shared gate applied to the resolved lot at the donation boundary | guarded | source-verified |
| 2 | Derived transfer id | `deriveDonationTransferId` | Id = year/day/neighbour/source; quantity-changed replay → `DUPLICATE_DONATION` | guarded | source-verified + runtime-probed |
| 3 | Daily intake cap | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | 1,000 units/day, nightly reset, `INTAKE_CAPACITY_EXCEEDED` | guarded | source-verified |
| 4 | Score neutrality | `environmentalQualityBreakdown` | Donated standing above neutral is subtracted before pricing | guarded | source-verified |
| 5 | No double credit | handler + `commitDonation` | Inventory/cash/receipts move once per transfer id | guarded | source-verified |

## Bottom line

All five §3 integrity properties hold in current source; no laundering path exists. The runtime probe confirmed `deriveDonationTransferId` contains no quantity/amount input (`donation-2026-100-N1-LOT-9`). Remaining findings are robustness/documentation observations only — see `findings-and-fixes.md`.

## Files

`shared-safety-gate.md`, `derived-transfer-id.md`, `daily-intake-cap.md`, `score-neutrality.md`, `no-double-credit.md`; `findings-and-fixes.md`.
