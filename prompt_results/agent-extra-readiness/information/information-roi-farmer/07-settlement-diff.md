# Stage 7 - Settlement diff

Verdict: **not re-probed**. The source shows where a delta would land, but the two fixed-seed seasons were not run in this batch.

## What the stage promises

The changed decision lands in cash, NAV or a different lot, yielding measurable
ROI rather than net cost.

## What the source predicts

- Cash: every purchase debits cash (`payCash`); a waived advice fee and a blocked
  spray are the offsets. A market_news subscription is cash-positive after one
  analyst visit (24,000 vs 50,000).
- NAV: sensor capital is bucketed (`src/farmbench/engine/scoring.ts#sensorCapitalCents`,
  385-408) so a sensor purchase is NAV-neutral at purchase; subscriptions and
  scouting are expensed (no NAV bucket) and only pay back through decisions.
- Lot choice: a fresh price signal can shift `sell_spot` within 100 bps
  (`src/farmbench/engine/market-advice.ts:526-536`); a scouting threshold can
  block a spray, leaving product in inventory.
- Trial: no engine consumer, so no settlement delta beyond the agent's own seed
  choice (IR-02).

## What is missing

- The A/B run itself: **not re-probed** (batch rule: no full suite, no game run).
  A source-only audit cannot produce the cash/NAV/lot diff, so ROI magnitudes
  remain unmeasured.

Runtime: **not re-probed**.
