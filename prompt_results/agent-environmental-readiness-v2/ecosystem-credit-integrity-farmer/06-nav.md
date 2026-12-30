# 6. NAV

## Question

`ecosystemNavCents`; do credits enter NAV or remain off the balance sheet?

## Answer

**Verified, unsettled credits do enter NAV as an `ecosystemCredits` receivable.**
They are not off-balance-sheet bookkeeping.

## Source trace

- `ecosystemNavCents(record, program)` returns `creditsIssued × credit_price`
  for a `verified` record that is not settled, 0 otherwise
  (`src/farmbench/engine/ecosystem-markets.ts`).
- `ecosystemCreditsNavCents(state, programs)` sums that over records where
  `status === 'verified'`, `!ecosystemCreditsSettled(record)` and
  `!hasLedgerOnceKey(...)`.
- `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents` uses
  `ecosystemCreditsNavCents` (catalog programmes) with a
  `settlementQuoteCents` fallback when no catalog is bound, and feeds the
  `ecosystemCredits` bucket.
- Bucket haircuts in `scoring.ts`: **1.0 holding**, **0.5 forced liquidation**
  (`FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits`), aliased as
  `ecosystemCreditsNavCents`.

## Runtime proof (seed 1)

From `probes/probe-ecosystem-loop.seed1.out` →
`downstreamWithAcceptedEvidence`:

| Point | NAV total | Ecosystem bucket |
|---|---|---|
| before verification | 22,149,715 | 0 |
| after `verify_ecosystem_credits` | 22,174,915 | **+25,200** |
| after `settle_ecosystem_credits` | 22,174,915 | 0 (cash +25,200) |

- The `+25,200` appears on verification and stays in total NAV when settled
  (the receivable converts to cash; no double count).
- `get_ecosystem_markets` after verification returns
  `totalNavCents: 25200`, `record.navCents: 25200` and
  `pendingClawbackCents: 50400`.

## What works

- Credits are a real, priced NAV bucket in both holding and forced-liquidation
  bases (100 % / 50 %).
- Settling does not change total NAV; it moves value from the receivable to
  cash.
- `ecosystemCreditsNavCents` correctly excludes settled records (0 after
  settle) and records whose field-year already settled.

## What is broken or missing

- **A second record on the same field-year still counts in NAV after the first
  settled (High, F2).** The once key includes `record.id`, so
  `ecosystemCreditsNavCents` keeps the duplicate in the bucket (observed
  25,200 instead of 0 in the failing
  `ecosystem-markets-supply-shocks.test.ts` case).
- **The NAV bucket is invisible in the core observation** (Medium, F5): the
  sales slice that would show `settlementQuoteCents` per record is pruned, and
  `externalities.ecosystemCredits` is only a record count, not cents.
- **A paper-only (enrolled, unverified) record adds no NAV but already cost the
  registry fee**, so it is strictly negative until verified — correct by
  design, but the agent sees no NAV readout of that loss unless it calls
  `get_ecosystem_markets`/`computeNav`.

## Evidence

- `probes/probe-ecosystem-loop.seed1.out` → `downstreamWithAcceptedEvidence.nav`,
  `.statusTool`, `.settle`, `.navAfterSettleBucket`.
- `probes/probe-profit.seed1.out` → `arm1PaperOnly` / `arm2Steward`
  `checkpoints` (`ecosystemBucketCents` after settle = 0).
- `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents`,
  `#FORCED_LIQUIDATION_HAIRCUTS`.

## Fix directions

1. Fix F2's once-key so NAV and settlement share one field-year identity.
2. Publish the ecosystem receivable cents and pending clawback in the core
   observation (or un-prune the ecosystem slice).
