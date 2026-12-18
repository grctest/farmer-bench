# Findings and fixes

Severity-ranked for the deferred-payment lens. Every finding carries either a
file/symbol live-caller chain or a fixed-seed probe result. No test suite was
run.

Summary: **1 critical, 3 high, 3 medium, 2 low.**

| Id | Severity | Finding |
|---|---|---|
| F-72-01 | Critical | Deferred-payment storage fee is a calibrated helper with no production caller and no exposure |
| F-72-02 | High | Seller shortfall writes the buyer-default marker, so the 50% haircut and buyer blacklist hit the farmer's own receivable |
| F-72-03 | High | `deferred_pay` cannot be reliably booked: provider schema hides `type` and `paymentDay` |
| F-72-04 | High | Partial wet delivery violates the forward-contract invariant and fails the run |
| F-72-05 | Medium | Deferred receivable is carried at par; the deferred-sale clawback input is never populated |
| F-72-06 | Medium | The collection scheduled leg is dead and deferred collection is outside the Night pass |
| F-72-07 | Medium | Silent payment-year shift can outlive the season; defaulted receivables and normal collection are invisible |
| F-72-08 | Low | Docs contradict code on buyer-default markers and collection authority |
| F-72-09 | Low | Fee band absent from menus/calibration report; Jan-1 waiver is not state-derivable |

---

## F-72-01 (Critical) Deferred-payment storage fee has no live caller

**Symptom.** `deferredPayStorageFeeCents` is exported and unit-tested but never
called by production code. A deferred-pay sale pays its receivable in full, so
delayed settlement costs nothing.

**Evidence.**
- Authority: `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents`
  (`:109-122`), rate `CONTRACT_FEE_BANDS.deferredPayStorage` (`:46`).
- Live-caller chain proving absence: `src/farmbench/engine/marketing-contracts.ts`
  imports seven other `calibrated-finance` fee helpers (`:14-23`) but not this
  one; `contractFeeBandMenu` (`marketing-contracts.ts:57-90`) omits the band and
  is the menu used by `get_contract_terms`
  (`src/farmbench/tools/registry/quotes.ts:750`), `get_negotiation_status`
  (`src/farmbench/tools/registry/advanced-systems.ts:207`), the contracts
  observation slice (`src/farmbench/engine/observe-views.ts:1922-1926`) and
  settlement receipts (`marketing-contracts.ts:130`). `scripts/calibration-report.ts`
  reports only the HTA lock fee from the same table (`:1129-1135`). Only
  `tests/unit/engine/calibrated-finance.test.ts:63-64` calls it.
- Probe (`seed: '1'`, deferred-pay 50 bu, payment day 40):
  `PAYMENT_CASH_DELTA=23000` with no fee line.

**Impact.** The entire scenario has no priced mechanic. An agent gets a free
year-long deferral and the score cannot tell a cash sale from a deferred one
except by when the receivable becomes cash.

**Fix.**
1. `marketing-contracts.ts`: import `deferredPayStorageFeeCents`; derive
   `storageMonths = max(1, ceil(((paymentYearIndex*365 + paymentDay) −
   (deliveryYearIndex*365 + deliveryDay)) / 30))` from persisted terms and persist
   `storageFeeCents` on `ForwardMarketingContract`
   (`src/farmbench/engine/markets.ts:262-293`).
2. Book it once at recognition: `receivables` debit (net), `storage` debit (fee),
   `crop_sales` credit (gross) in `settleDueForwardContracts`
   (`marketing-contracts.ts:1279-1316`), and collect the net receivable at
   `:876-935`. Never read a caller fee.
3. Add `deferred_pay_storage` to `contractFeeBandMenu` with a per-month unit
   (`ContractFeeBandLine`, `marketing-contracts.ts:49-54`), and a
   `contract-deferred-storage-fee` observation to `scripts/calibration-report.ts`.
4. Add an invariant (`src/farmbench/engine/state/invariants.ts:1752-1855`) that
   the fee is a non-negative safe integer `<= receivableCents`.

---

## F-72-02 (High) Seller shortfall triggers the buyer-default haircut

**Symptom.** A farmer's under-delivery on a deferred-pay contract writes
`buyer_default:<contractId>`. At payment day the code treats that as buyer
nonpayment: 50% of the farmer's receivable is written off, the buyer is
blacklisted, buyer standing drops 25 and buyer reputation is hit twice. The
farmer already paid the buyback penalty and carries a buyback lien.

**Evidence.**
- Writer: `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
  (`:1367-1377`, `applications.includes(buyerDefaultKey(contract.id))` check at
  `:1369`, push at `:1373`).
- Reader: same function `:876-884` (`buyerDefaults` → `haircutCents =
  round(receivable × BUYER_DEFAULT_HAIRCUT_PCT)`), blacklist/standing
  `:968-989`, `recordDefaultReputation(next, contract.buyer, haircutCents)`
  `:1037`. Constants at `:148`, `:151-163`.
- No other writer: source-wide `buyer_default` search yields only
  `marketing-contracts.ts` plus the observation projection
  (`observe-views.ts:1902-1938`).
- Probe (`seed: '1'`, 100 bu deferred-pay contract, 50 bu delivered):
  `AFTER_DELIVERY status=defaulted receivable=23000 shortfall=50 delivered=50`,
  `MARKERS=["buyer_default:FWD-0-1-0001"]`,
  `PAYMENT_CASH_DELTA=11500` (50% haircut), versus 23,000 for a full delivery.
- Doc contradiction: `lat.md/marketing-channels.md#Forward contracts and collections`
  says a seller shortfall does not set the marker and no public workflow writes it.

**Impact.** A self-inflicted 50% loss on a legitimate receivable plus collateral
damage to an innocent buyer's standing; the agent has no way to distinguish this
from a real buyer default.

**Fix.**
- `marketing-contracts.ts:1367-1377`: write a distinct `seller_shortfall:<id>`
  marker or nothing; never `buyerDefaultKey`.
- `marketing-contracts.ts:1386-1411`: remove the buyer `counterpartyStanding`
  reduction and the `recordDefaultReputation(next, contract.buyer, …)` call on a
  seller shortfall.
- `marketing-contracts.ts:863-875`: require `contract.status === 'pending_payment'`
  (or an explicit buyer-default flag) before applying a haircut.
- `marketing-contracts.ts:174-189`: stop accepting a bare `buyer_default:` marker
  as appeal evidence when that marker was written by the seller path;
  `market-channels.ts:319-333` should not hardcode `granted = true` around an
  unused seeded draw.

---

## F-72-03 (High) `deferred_pay` is not expressible through the provider schema

**Symptom.** The tool description advertises `deferred_pay`, but the model-facing
schema for `sign_marketing_contract` has neither `type` nor `paymentDay`.
`signForwardContract` requires `paymentDay` for deferred pay
(`marketing-contracts.ts:435-438`) and the handler defaults it to 0
(`markets.ts:613-621`), so a schema-following model can never complete the
required terms.

**Evidence.**
- Tool entry: `src/farmbench/tools/registry/markets.ts:437-442` (description
  names `deferred_pay` only), `:504`, `:613-621`.
- Schema builder: `src/farmbench/tools/registry.ts:435-465`
  (`fallbackInputSchema`) → `:392-413` (`mutationToolArgKeys` drops fallback keys
  whose words are absent from the description).
- Fallback table does carry them:
  `src/farmbench/tools/input-schema-fallbacks.json` `tools.sign_marketing_contract`
  includes `type`, `paymentDay`, `payment_day`.
- Registry probe:
  `PROVIDER_KEYS=…(no type, no paymentDay)…`, `HAS_PAYMENT_DAY=false`,
  `VALIDATION_KEYS_HAS_PAYMENT_DAY=true` (the dispatcher would accept a guessed
  key, but the model never sees it).

**Impact.** The deferred settlement stream is effectively unreachable for a
native tool-calling agent; only a scripted/raw caller can sign it.

**Fix.**
- `src/farmbench/tools/registry/markets.ts`: add an explicit `inputSchema` to
  the `sign_marketing_contract` entry declaring `type`
  (`forward|deferred_pay|hta|basis|min_price`) and `paymentDay`/`payment_day`,
  with `allOf: [{ if: { required: ['type'], properties: { type: { const:
  'deferred_pay' } } }, then: { required: ['paymentDay'] } }]`.
- Alternatively, name "contract type" and "payment day" in the description so
  `mutationToolArgKeys` retains them, and add the conditional group to
  `CONDITIONAL_REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:613-635`).

---

## F-72-04 (High) Partial wet delivery breaks the contract invariant

**Symptom.** The delivery loop computes `shortfallQuantity` from gross bushels
but accumulates `deliveredQuantity` in paid (scale-shrunk) bushels. The hub
invariant requires `deliveredQuantity + shortfallQuantity == quantity`, so any
partial delivery of wet grain throws at the next validated tick (Night close).

**Evidence.**
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`:
  gross/paid split `:1232-1259`, accumulation `:1307-1315`, shortfall
  `:1318-1329`.
- `src/farmbench/engine/state/invariants.ts` (`:1846-1851`):
  `Math.abs(contract.deliveredQuantity + contract.shortfallQuantity − contract.quantity) > 1e-8`.
- Probe (`seed: '1'`, 100 bu deferred-pay contract, 60 bu of 15.5% corn,
  catalog grain handling):
  `AFTER_DELIVERY status=defaulted delivered=59.595 gross=60 shrink=0.405
  shortfall=40 receivable=27234`,
  `INVARIANTS_THROW=forward contract FWD-0-1-0001 is invalid`.

**Impact.** A plausible agent action (sell a wet lot short of contract quantity)
turns into a run-ending invariant failure rather than a priced shortfall.

**Fix.** In `marketing-contracts.ts:1322-1329`, set
`deliveredQuantity = contract.quantity − excusedQuantity − shortfallQuantity`
(keeping paid quantity in `scaleShrinkQuantity`/revenue), or change the invariant
at `invariants.ts:1846-1851` to compare
`(contract.grossDeliveredQuantity ?? contract.deliveredQuantity) +
contract.shortfallQuantity` with `contract.quantity`. Keep scale shrink counted
against revenue only, per `lat.md/marketing-channels.md`.

---

## F-72-05 (Medium) Deferred receivable at par; settlement-risk clawback dead

**Symptom.** A deferred receivable is a `receivables` ledger asset and NAV prices
it at par in both bases, even though the buyer-default path can erase 50%. The
published `deferredSaleClawbackCents` is never fed in the live attempt path.

**Evidence.**
- `src/farmbench/engine/scoring.ts#computeNav` prices receivables
  (`:811`, `:849`, `:901`); `NAV_BUCKET_BASES.receivables = 'par'` (`:133`) and
  `FORCED_LIQUIDATION_HAIRCUTS.receivables = 1` (`:1063`, `:1095`).
- `scoring.ts#deferredSaleClawbackCents` (`:1597-1608`) and
  `DEFERRED_SALE_SETTLEMENT_RISK_PCT` (`:1591`) are only reached through
  `terminalSettlementPayout(..., deferredSaleExposureCents)` (`:1702-1712`).
- Live caller passes nothing: `src/farmbench/season/attempt.ts:636-639` →
  `terminalSettlementPosting` (`:197-229`) → `config.deferredSaleExposureCents ?? 0`
  (`:206-211`). `get_insolvency_status` also passes nothing
  (`src/farmbench/tools/registry/finance.ts:1789-1793`).

**Impact.** Default risk is invisible to the score; a receivable that can never
settle inside the season is still full NAV.

**Fix.** Derive `deferredSaleExposureCents` from
`state.market.contracts.filter(c => c.type === 'deferred_pay' && (c.receivableCents
?? 0) > 0)` at `season/attempt.ts:636` and `finance.ts:1789`, and pass it through.
Optionally discount deferred receivables in the forced-liquidation bucket using
the same published risk percentage.

---

## F-72-06 (Medium) Dead collection leg; no Night pass

**Symptom.** `settleDueCollections` and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS`
can never run because `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` means no
`collection` scheduled item is ever created. Separately, deferred collection is
not part of Night settlement at all; it is the Evening markets tick.

**Evidence.**
- `src/farmbench/engine/marketing-contracts.ts`: constants `:163`, producer
  `:940-967` and `:1025-1035`, consumer `:323-371`, call `:1040`.
- Only caller of `settleDueForwardContracts` is the markets tick:
  `src/farmbench/engine/market-system.ts:548`, phase-gated inside the function at
  `marketing-contracts.ts:863-875`.
- `src/farmbench/engine/finance-system.ts:130-196` (Night composer) and
  `src/farmbench/engine/finance/transfers-night.ts` contain no deferred-pay pass.

**Impact.** The published delayed-collection mechanic is a no-op; the finance
subsystem never sees deferred settlement, contrary to
`lat.md/finance-night.md` and `lat.md/finance.md#Night settlement`.

**Fix.** Either set a non-zero recovery and exercise the collection path, or
delete `settleDueCollections`, `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` and the
`kind: 'collection'` branch. Move/mirror the deferred payment into a
`deferredCollectionNight` in `finance/transfers-night.ts`, registered in
`createFinanceSystem` with a ledger once-key.

---

## F-72-07 (Medium) Silent payment-year shift; invisible collection

**Symptom.** A deferred contract whose `paymentDay <= deliveryDay` is silently
pushed to the next crop year; late-season deliveries can therefore collect
after the 365-day horizon while the receivable still counts in NAV. The normal
collection posts no notice, and a defaulted receivable gets no deadline.

**Evidence.**
- Shift: `src/farmbench/engine/marketing-contracts.ts:520-525`.
- No notice on normal payment: `:876-935` (only buyer-default notices at
  `:990-1024`); ledger memo at `:890`.
- Deadline only for `pending_payment`: `src/farmbench/engine/observe-alerts.ts:626-653`.

**Impact.** An agent cannot see when (or whether) the cash will arrive, and a
defaulted receivable is collected off-calendar.

**Fix.** Return a `paymentBeyondHorizon` warning or refusal at signing when the
effective absolute payment day exceeds the attempt horizon; emit a
`DEFERRED_PAYMENT_RECEIVED` notice with gross/fee/haircut/net; include any
contract with `receivableCents > 0` in `namedDeadlines` regardless of status.

---

## F-72-08 (Low) Docs contradict the code

**Symptom.** `lat.md/marketing-channels.md#Forward contracts and collections`
states that seller shortfalls "do not blacklist the buyer or set a buyer-default
marker" and that no public workflow writes the marker; the code writes it at
`marketing-contracts.ts:1373` and blacklists at `:979-983`. The same page calls
`settleDueCollections` the receivable collector although it is fed only by the
dead branch above.

**Evidence.** `lat.md/marketing-channels.md:37` versus
`marketing-contracts.ts:1367-1377`, `:876-935`, `:968-989`.

**Fix.** After F-72-02/F-72-06 are resolved, update `lat.md/marketing-channels.md`
to describe the actual writer/reader of each marker and the actual collection
authority.

---

## F-72-09 (Low) Fee band not observable; Jan-1 waiver not state-derivable

**Symptom.** Even if wired, `deferredPayStorageFeeCents` takes
`paymentAfterJan1` (a caller boolean) and `storageMonths` (a caller number) with
no state derivation, and the fee band appears in no calibration report or
observation. The crop-year clock has no calendar month, so "after Jan 1" cannot
be computed from state; waiving it would zero the longest deferrals.

**Evidence.** `src/farmbench/engine/calibrated-finance.ts:105-122`;
`src/farmbench/tools/registry/quotes.ts:750` and
`src/farmbench/engine/observe-views.ts:1922-1926` (menus without it);
`scripts/calibration-report.ts:1129-1135` (only HTA lock reported).

**Fix.** Replace the boolean with a run-day fee holiday (or remove it), derive
months from persisted contract dates, and add the fee to the menus and the
calibration report as described in F-72-01.

---

## Stage verification matrix

| Stage check | Result |
|---|---|
| Orientation exposes deferred term | Partial — `type`/`paymentDay` absent from provider schema |
| Orientation exposes storage-fee schedule | No |
| Orientation exposes collection day | Only after booking, and only while `pending_payment` |
| Orientation exposes counterparty standing | Yes (`get_market_standing`, observation slices) |
| Fee derives from bushels × time | Yes, as a pure function |
| Fee has a live caller | No |
| Caller can waive the fee | Moot — no caller; `paymentAfterJan1` would waive it |
| Receivable books once | Yes, to `receivables` |
| Receivable is net of fee | No |
| Haircut applies once to the receivable | Yes, but on the wrong trigger |
| Haircut avoids double-charging the fee | No fee exists to double-charge |
| Collection on the due day exactly once | Yes, on the Evening markets tick |
| Collection in the Night pass | No |
| Withdrawn/rebooked sale fails closed | Yes after recognition (`status !== 'open'` gates) |
| Fixed-seed full deferred sale reaches cash | Yes, at par, no fee |
| Fixed-seed partial wet delivery keeps state valid | No — invariant throws |
