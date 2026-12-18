# Stage 8 — Settlement and evidence

Question: over a fixed-seed 365-day year, does the value actually land in cash, receivables,
NAV or buyer standing, or is the mechanic cosmetic?

## What the paths prove

- **source-verified** Cash: `postSpecialtySettlement` posts a balanced `cash` debit /
  `crop_sales` credit and rewrites `finance.cashCents` from the ledger balance
  (`markets-specialty.ts:1787-1808`). A positive `payableCents` is the posted amount.
- **source-verified** NAV: cash is a NAV asset (`engine/scoring.ts#computeNav`), so a posted
  premium moves both cash and holding NAV; the lot is removed by
  `consumeInventoryQuantity` (`markets-specialty.ts:1601-1606`), so the value moves from
  inventory to cash rather than being duplicated.
- **source-verified** No receivable is created: the specialty path pays immediately. The
  deferred-payment style receivable exists only for forward contracts
  (`engine/marketing-contracts.ts`, `events-markets.md`), not for specialty settlement.
- **source-verified** No buyer standing moves: `postSpecialtySettlement` calls no
  reputation/standing writer (`markets-specialty.ts:1741-1904`), and the specialty delivery
  row cannot trigger `applyDeliveryWindowMisses` because it carries no quantity
  (`engine/market-system.ts:1023-1037`).
- **source-verified** The only Night-side consumer of a persisted specialty identity is the
  limit-order gate (`market-system.ts:1583-1610`), which refuses a non-conforming lot instead
  of paying a premium.
- **source-verified** Premium is bounded: capped at `MAX_IP_PREMIUM_CENTS_PER_BU` (500) and
  only paid when persisted gates pass (`markets-specialty.ts:1150-1158`, `:1354-1359`).

## What is broken or missing

- **source-verified (High)** The premium is not fungible across units: a dry-bean lot is paid
  its per-bushel premium per pound (`markets-specialty.ts:1348-1359`, 60 lb/bu grain profile),
  which inflates the cash posted for the same physical lot by roughly 60×.
- **source-verified (High)** The conforming-lot path can dead-end after planting because the
  seed lot is consumed and the persisted sample is not read back (`markets-specialty.ts:254-360`,
  `input-market.ts:1527`).
- **source-verified (Medium)** The premium is payable without any filed document when the
  settlement omits `contractId` (probe P3), and for programmes whose gates are all waived
  (`ethanol_processor`, `fresh_pumpkin`) the premium is payable on document names alone
  (`specialty-contracts.ts:872-912`, `:1190-1263`; `file_specialty_document` records no
  evidence, `markets-specialty.ts:562-615`).
- **source-verified (Medium)** A signed contract that is never delivered is never penalized:
  its scheduled row is inert (`markets-specialty.ts:514-532`, `market-system.ts:1023-1037`),
  and shortfall is only charged if the agent itself calls settlement
  (`markets-specialty.ts:1390-1397`).
- **not-run** A full 365-day scored season was not executed (operator constraint: no test or
  golden runs). The year-level conclusion therefore rests on the source-verified call chains
  above plus the three `--seed 1` dispatcher probes in stage 7, not on an end-to-end run.

## Verdict contribution

The mechanic is **real, not cosmetic**: it posts cash through the ledger and moves NAV, and
the gates genuinely refuse. But it is not yet trustworthy end-to-end: the unit-scaling bug
overpays one programme family, the seed-lot dependency can block a conforming lot, and the
delivery obligation is notice-only. Fix the two High findings before relying on specialty
premium in a scored year.

Evidence: **source-verified**, **runtime-probed** (stages 4 and 7), **not-run** (full-year).
