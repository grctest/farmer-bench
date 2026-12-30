# Stage 5 — Cross-instrument gates

## Scope

Verify `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, covenant checks
(`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢), and
insurance-maintained requirements gate the instrument at every relevant sale or payment
outlet. Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Evidence
class: `source-verified` only.

## Lien gate (pledged collateral)

- `lienSaleGuard` (`src/farmbench/engine/lender.ts#lienSaleGuard`) delegates to the one
  `lienSaleDecision`, returning `SALE_REQUIRES_LIEN_RELEASE` with
  `enablingTool: pay_off_lien` (no payoff) or `release_lien` (payoff posted).
- `lienSaleStatusForLot` (`src/farmbench/engine/lender.ts#lienSaleStatusForLot`) is the
  shared query publishing `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`,
  `code`, `enablingTool`, so lot badges and refusals agree.
- Sale outlets that call the guard/status (35 occurrences of `lienSaleGuard(` /
  `lienSaleStatusForLot(` in `src/farmbench`, including the two definitions):
  `src/farmbench/tools/settlement-guard.ts` (generic lot guard), `markets.ts` (spot/elevator
  and forward delivery), `machinery.ts`/`machinery-auction.ts` (equipment), `structures.ts`,
  `diversification.ts` (energy sites and `power_export`), `food-safety-residue-lab.ts`,
  `value-added-processing.ts` (finished goods), `crop-animal-expansion.ts`, live-stock
  routes, plus `fishLienSaleGuard` for fish lots.
- `recordCollateralPledge` (`pledge_collateral` tool) requires a resolvable machine,
  structure or lot (`resolveCollateralValueCents`, `INELIGIBLE_COLLATERAL` for stored grain
  without a warehouse receipt, `UNKNOWN_COLLATERAL` otherwise). `recordLienRelease` /
  `release_lien` requires a pledge **and** a posted payoff
  (`hasLienPayoff` / `lender_payoff:` artifact); `pay_off_lien` pays operating principal
  from cash and refuses
  with `INSUFFICIENT_FUNDS` naming `sell_spot` (no circular borrow hint).
- A pledge **raises** borrow headroom by 60% of value (it never blocks a draw) and blocks
  disposal until release.

## Covenant gates

- `covenantResults` — 7 covenants: `min_working_capital` (500,000¢),
  `max_debt_to_nav` (0.6), `min_current_ratio` (1.2), `capex_cap` (200,000¢),
  `no_new_debt`, `insurance_maintained`, `no_collateral_sale_without_consent`.
- `checkLenderCovenants` runs Nightly from day 306 and at day 275 for rollover; a waiver
  costs 25,000¢ per breach (`WAIVER_REQUEST_FEE_CENTS`); the cure window is 7 days; a
  breach defaults the line only after the cure day.
- `insurance_maintained` is farm-level at the Night check
  (`cropPolicyActiveFor(state)` with no crop id → any active crop policy). Per-crop
  insurance checks happen only where a sale names the crop.
- `no_new_debt` / `no_collateral_sale_without_consent` are watched via markers
  (`new_debt_without_consent:<year>`, `collateral_sold_without_consent:<year>`); they are
  written by `borrow_operating_line` (only when `consent: true` was refused) and the
  collateral-sale path, and cleared by a granted consent or a clean covenant check.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `pledge_collateral`, `release_lien`, `pay_off_lien`, `file_lender_package`, `get_lender_status` registered once |
| Reachable | pass | all M/A/E; `get_lender_status` all phases |
| Executed | pass (source) | guard is called from every lot/machine/structure sale path; covenant check runs in `covenantsNight` |
| Effective | pass | a pledged unreleased lot is refused at each outlet; a pledge of a stored lot without a receipt is refused |
| Observable | pass | lot status fields; notices; `get_lender_status` covenant list and breaches |
| Settled / durable | pass | markers year-scoped, serialized, validated by `assertProgramsState` |
| Repeatable | pass | one guard authority across outlets; idempotent pledge/release |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_collateral_pledge` (alias), `record_lien_release` (alias), `file_lender_package` |
| Handler | `financeCreditToolEntries` (`src/farmbench/tools/registry/finance-credit.ts`) |
| Engine mutation | `recordCollateralPledge`, `recordLienPayoff`, `recordLienRelease`, `deriveCollateralFunds`, `resolveCollateralValueCents` |
| Night caller | `checkLenderCovenants` via `covenantsNight`; `rolloverOperatingLine` |
| Persisted state | `programsState.applications` markers and `funds` (`collateral_value:*`), `finance.cashCents`, ledger |
| Invariants | `assertProgramsState` (unique, year-scoped markers, funds non-negative), ledger balance |
| Observation / alert | `lender` block, lot status, `get_lender_status` |
| Ledger / NAV | payoff debits `operating_loan`, credits `cash`; pledge does not change inventory NAV (documented) |
| Evidence class | `source-verified` |

## Findings

- **OL-18 (Low)** — for a farm with a filed package and a non-empty borrowing base,
  `borrow_operating_line`'s `effectiveLimitCents = persistedLimit + collateralHeadroom`
  counts pledged collateral twice (once inside the persisted borrowing base, once as 60%
  headroom). Fix: compute the headroom against the tier cap only, or subtract the
  collateral already included in the persisted base.
- **OL-17 (cross-ref, Low)** — refused consent draws still land.

## What this stage cannot claim

No dispatcher probe was run; outlet-by-outlet refusal sequences are source-verified, not
runtime-probed.
