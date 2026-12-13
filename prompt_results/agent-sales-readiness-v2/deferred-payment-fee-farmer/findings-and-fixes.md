# Findings and fixes - deferred payment fee

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (money mint / state corruption), High (advertised capability dead,
materially misleading, economically exploitable), Medium (partial mechanic, hidden state,
material agent friction), Low (localized drift).

## F-72-01 - `deferredPayStorageFeeCents` has no live caller: the storage fee is never charged

- **Severity:** High (published calibrated schedule is dead; delayed settlement has no price)
- **Location:** `src/farmbench/engine/calibrated-finance.ts:107-120`
  (`deferredPayStorageFeeCents`), `:44` (`CONTRACT_FEE_BANDS.deferredPayStorage`),
  `src/farmbench/engine/marketing-contracts.ts:636-662` (signing charges only min-price
  fees), `:1258-1300` (delivery books the receivable gross), `:855-892` (collection pays
  the receivable).
- **Why it matters:** a grep over `src/` finds only the definition (plus the unit test at
  `tests/unit/engine/calibrated-finance.test.ts:63-64`). No engine, registry or Night call
  computes the fee; the deferred-pay contract stores no storage months and never deducts
  anything. The seller defers payment for free, and the published 5c/bu/month schedule
  never reaches the ledger.
- **Fix:** derive storage months from delivery to payment (and the post-Jan-1 flag from
  `paymentYearIndex > deliveryYearIndex`), persist `storageFeeCents` on the contract and
  deduct it once at recognition or collection with an explicit settlement line.
- **Regression scenarios:**
  - Positive: 1,000 bu delivered day 200 and paid day 290 charges 15,000c exactly once.
  - Negative: payment after Jan 1 charges zero; a caller-supplied fee is ignored and
    echoed.

## F-72-02 - Buyer default is unreachable: nothing writes the `buyer_default:` marker

- **Severity:** High (advertised haircut never applies in a real run)
- **Location:** `src/farmbench/engine/marketing-contracts.ts:150-152`
  (`buyerDefaultKey`), `:855-859` (read at collection), `:143-148`
  (`BUYER_DEFAULT_HAIRCUT_PCT`), `src/farmbench/engine/observe-views.ts:1478-1484`
  (observation), `src/farmbench/tools/registry/market-channels.ts:365` (appeal clears).
- **Why it matters:** the marker is only read or cleared; no tool, event, Night pass or
  standing threshold records it. Unit tests inject it directly, so the haircut branch is
  exercised only in tests. The farm can never experience buyer nonpayment, and
  `appeal_contract_default` can never have a real denial to appeal. `lat.md` documents
  the gap, which confirms it is not a hidden runtime path.
- **Fix:** add a state-derived default writer (payment overdue by N days, a seeded buyer
  failure event, or a standing threshold) that records the marker and emits a notice with
  `appeal_contract_default` as the enabling tool.
- **Regression scenarios:**
  - Positive: a missed payment records the marker and collection pays 50% with a loss
    notice.
  - Negative: an on-time payment never records a marker; the evening tick never applies a
    second haircut.

## F-72-03 - Deferred payment is plain spot with no premium or deferral discount

- **Severity:** Medium (no time value, no risk price)
- **Location:** `src/farmbench/engine/marketing-contracts.ts:609-611` (deferred uses
  `spotPrice`, forward uses `forwardOfferPriceCents`), `:519-531` (payment may be up to a
  year later).
- **Why it matters:** a seller who delivers now and is paid up to a year later receives the
  same price as a cash spot sale and pays no storage fee, so the deferral is economically
  free for the buyer. The published forward premium and the calibrated storage band are
  both bypassed by choosing `deferred_pay`.
- **Fix:** price deferred pay as spot minus the storage/time discount (or spot plus a
  deferral premium), using the same calibrated band; keep the caller out of the price.
- **Regression scenarios:**
  - Positive: a 6-month deferral yields a lower net price than cash spot, by the
    calibrated schedule.
  - Negative: a caller `price` argument still cannot change the deferred price.

## F-72-04 - Deferred receivable is carried at par in NAV; no exposure is derived from it

- **Severity:** Medium (risk not reflected)
- **Location:** `src/farmbench/engine/scoring.ts:1093` (receivables haircut 1),
  `:1611-1629` (`deferredSaleClawbackCents`), `:1686-1741`
  (`terminalNavAssessment` reads a caller-supplied exposure),
  `src/farmbench/season/attempt.ts:136`, `:168`.
- **Why it matters:** the pending receivable is an asset at face value even though it is unpaid and defaultable, and the 20% settlement-risk clawback only runs when a runner config supplies `deferredSaleExposureCents`. Nothing derives that exposure from `pending_payment` contracts, so the deferred stream's risk is invisible to NAV.
- **Fix:** derive the exposure from pending deferred receivables (sum of `receivableCents` for `pending_payment`) for terminal NAV, or document the exposure as operator-only.

## F-72-05 - `signForwardContract` claims to reserve crop quantity but no reservation exists

- **Severity:** Medium (hidden state; overselling possible)
- **Location:** `src/farmbench/engine/marketing-contracts.ts:410` (doc comment), `:665-694`
  (contract persisted with no reservation field), `:1160-1172` (delivery iterates lots).
- **Why it matters:** the doc says the accepted contract "reserves the committed crop quantity", but no reservation state is written. An agent can sign several deferred-pay contracts for the same crop beyond inventory; the first delivery settles, later ones become shortfalls with buyback penalties. The contract status cannot show "committed but unsold".
- **Fix:** track reserved quantity per contract on the market state (or in `programsState.funds`) and subtract it from available inventory, or correct the doc and surface the shortfall risk in the sign result.

## F-72-06 - The fee schedule is not published and the fee has no settlement line

- **Severity:** Low (orientation drift)
- **Location:** `src/farmbench/engine/marketing-contracts.ts:57-90`
  (`contractFeeBandMenu` omits `deferredPayStorage`),
  `src/farmbench/tools/registry/quotes.ts:725-763` (`get_contract_terms`),
  `:780-812` (`get_contract_settlement`).
- **Why it matters:** an agent reading the fee menu or settlement lines would conclude deferred payment is free; the deferred band exists only in `CONTRACT_FEE_BANDS`. There is also no pre-sign quote for a prospective contract.
- **Fix:** add the deferred band (per month) to the menu, add `storageFeeCents`/`paymentMonths` to settlement rows, and expose a read-only contract quote.

## F-72-07 - Collection runs in Evening (not Night) and the payment-year shift is silent

- **Severity:** Low (documented phase and hidden rule)
- **Location:** `src/farmbench/engine/marketing-contracts.ts:845-849`,
  `src/farmbench/engine/market-system.ts:551`, `marketing-contracts.ts:519-531`.
- **Why it matters:** the prompt and docs describe Night settlement, but collection is gated on the Evening phase of the market tick. Also a requested `paymentDay <= deliveryDay` is not rejected (only equality is); it silently becomes a next-year payment, and the sign result does not explain the shift.
- **Fix:** move collection into the Night pass (or fix the docs) and echo the resolved `paymentYearIndex` with its reason in the signing result.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-72-01 | High | storage fee helper dead |
| F-72-02 | High | buyer default unreachable |
| F-72-03 | Medium | free deferral / no time value |
| F-72-04 | Medium | receivable at par, no derived exposure |
| F-72-05 | Medium | no quantity reservation |
| F-72-06 | Low | fee schedule not published / no fee line |
| F-72-07 | Low | Evening collection / silent next-year shift |

Counts: Critical 0 · High 2 · Medium 3 · Low 2.
