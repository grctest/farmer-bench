# Stage 2 — Fee authority

Question: does `deferredPayStorageFeeCents` derive the charge from bushels and days, with a
caller fee argument ignored?

## What works (source-verified)

- The helper is a pure function of quantity + storage time and a published calibrated band:
  `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` (line 111-124)
  reads `CONTRACT_FEE_BANDS.deferredPayStorage.centsPerBuPerMonth` (`= 5`, line 48):
  `round(quantityBu * storageMonths * 5)`, with `paymentAfterJan1` returning `0`.
- It cannot be driven by a caller argument: the helper takes only
  `(quantityBu, storageMonths, paymentAfterJan1)`, and `sign_marketing_contract` rejects
  extra fee args at the schema boundary (probe: passing `storageFeeCents` / `feeCents`
  returned `VALIDATION_ERROR`).
- Related contract fees (HTA lock, basis lock, min-price premium) **are** wired to their
  helpers: `signForwardContract` posts basis-lock (`marketing-contracts.ts:760-790`) and
  min-price fees (`marketing-contracts.ts:660-690`).

## What is broken (source-verified + runtime-probed)

- **`deferredPayStorageFeeCents` has zero production callers.** Identifier search over
  `src/` returns only its declaration (`calibrated-finance.ts:111`); its only reference is
  `tests/unit/engine/calibrated-finance.test.ts:15,63-64`. It is not exported from the
  public API (`src/farmbench/public/*`) and not listed in `api-manifest.json`. The live
  caller chain that must exist —
  `signForwardContract` / `settleDueForwardContracts` — never calls it.
- Consequence 1: **signing a deferred-pay contract charges no fee.** The only sign-time
  postings in `signForwardContract` are for `basis` and `min_price`
  (`marketing-contracts.ts:660-690`, 760-790); the `deferred_pay` branch (lines 736-740)
  only sets `paymentYearIndex`, `paymentDay`, `receivableCents: 0`.
- Consequence 2: **delivery/settlement charges no fee either.** `settleDueForwardContracts`
  (`marketing-contracts.ts:973`) computes `receivableCents += sale.revenueCents`
  (line 1453-1455) from the gross `sellSpotLot` result; no storage or service fee is
  subtracted, and no fee is applied at collection (lines 1018-1053).
- Consequence 3: `contractFeeBandMenu` omits the band entirely, so no agent-visible fee
  menu knows `deferred_pay_storage` exists (`marketing-contracts.ts:56-88`,
  `quotes.ts:762`).
- Consequence 4: the fee is described as `centsPerBuPerMonth` (menus) while a contract has
  day-granularity `deliveryDay`/`paymentDay`; no conversion exists anywhere, so even wiring
  the helper would need a months-from-days derivation.

## Runtime probe (seed 1)

`sign_marketing_contract` → corn, 1000 bu, delivery day 10, payment day 40, deferred_pay:
`priceCentsPerUnit: 460`, `paymentYearIndex: 0`, `paymentDay: 40`, `receivableCents: 0`.
After delivery the receivable is `460000` (= 1000 × 460), gross; no storage-fee leg
appears in the ledger. (The helper's own `paymentAfterJan1` carve-out can zero some
dates, but that is moot: no live caller exists.)

## Status

- Evidence class: `source-verified` (caller chain) + `runtime-probed (seed 1)` (gross
  receivable; schema rejects caller fee args).
- Outcome: **broken.** The published schedule is a test-only helper; the sale is free.
- Findings: F-01 (High), F-02 (Medium), F-05 (Low).

