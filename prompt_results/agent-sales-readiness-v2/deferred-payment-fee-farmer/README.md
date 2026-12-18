# Deferred-payment-fee farmer — agent sales-readiness audit

Scenario prompt: `prompts/sales-prompts/72-deferred-payment-fee-farmer.md`
Codebase: `/workspace/farmer-bench` (FarmBench, realism_v1, 365-day season, four phases/day)
Audit lens: deferred-payment settlement for crop marketing contracts, with the
published storage-fee schedule as the single narrow revenue/cost stream.

## Verdict

**FAIL for this lens — not agent-ready.** The operational loop is only half
real. A deferred-pay contract can be signed (by a scripted caller), the
delivered value is booked once as a receivable, and the receivable is collected
once. But:

- the published deferred-payment storage fee
  (`deferredPayStorageFeeCents`) has **no production caller anywhere** and is
  not exposed in any fee menu, calibration report or public API surface, so
  delayed settlement has **no price**;
- the only live writer of the buyer-default marker is the **seller's own
  delivery shortfall**, so the 50% `BUYER_DEFAULT_HAIRCUT_PCT` lands on the
  farmer's receivable after the farmer has already paid the buyback penalty,
  and the innocent buyer is blacklisted and loses standing/reputation;
- the provider-facing schema for `sign_marketing_contract` does not expose
  `type` or `paymentDay`, so an AI agent cannot reliably book a deferred sale
  at all;
- a partially delivered wet lot corrupts contract state and fails the Night
  invariant (`forward contract … is invalid`).

The deferred receivable also counts at par in both NAV bases, and the
deferred-sale clawback input is never populated in the live attempt path, so
default risk is unobservable and unpriced.

## Stage map

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial — deferred type advertised but terms not exposed; fee schedule invisible; standing visible |
| 2. Fee authority | [stage-2-fee-authority.md](stage-2-fee-authority.md) | Broken — calibrated helper, zero callers |
| 3. Receivable recognition | [stage-3-receivable-recognition.md](stage-3-receivable-recognition.md) | Partial — books once to receivables, never nets the fee; invariant fault on partial wet delivery |
| 4. Default | [stage-4-default.md](stage-4-default.md) | Broken — haircut is real but triggered by the seller's shortfall, not buyer nonpayment |
| 5. Collection | [stage-5-collection.md](stage-5-collection.md) | Partial — Evening collection works once; the "collection" scheduled leg is dead; no Night pass |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 9 findings: 1 critical, 3 high, 3 medium, 2 low |

## Method

- Read `README.md` and the non-test `lat.md` docs named by the prompt (and the
  surrounding architecture/tooling docs), never `lat.md/tests/**` or
  `lat.md/.cache/**`.
- Traced the loop through the live source: `sign_marketing_contract` →
  `signForwardContract` → `createMarketSystem`/`settleDueForwardContracts` →
  `sellSpotLot(settlementAccount='receivables')` → `settleDueForwardContracts`
  payment branch → `settleDueCollections`.
- Verified the `finance` Night composer and `finance/transfers-night.ts` own no
  deferred-pay pass.
- Ran three lightweight, fixed-seed (`seed: '1'`) engine probes plus one
  registry schema probe. No test suite, golden test or `bun test` was run.

## Fixed-seed probe ledger (seed `'1'`)

| Probe | Result |
|---|---|
| Provider schema for `sign_marketing_contract` | `HAS_PAYMENT_DAY=false`; `type` absent from provider keys; dispatch validation still accepts `paymentDay` |
| Deferred-pay 50 bu, full delivery, payment day 40 | `AFTER_DELIVERY status=pending_payment receivable=23000`; `PAYMENT_CASH_DELTA=23000`; **no storage fee** |
| Deferred-pay 100 bu, 50 bu delivered | `status=defaulted receivable=23000 shortfall=50 delivered=50`; `MARKERS=["buyer_default:FWD-0-1-0001"]`; `PAYMENT_CASH_DELTA=11500` (50% haircut) |
| Deferred-pay 100 bu, 60 bu wet (15.5%) delivered | `delivered=59.595 gross=60 shrink=0.405 shortfall=40 receivable=27234`; `INVARIANTS_THROW=forward contract FWD-0-1-0001 is invalid` |

## Constraints honored

- No source file outside this result folder was modified.
- No tests or test suite were run; evidence is file/symbol plus the fixed-seed
  probes above.
