# Gate 10 — Repeatable and economical (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730/1095 for the multi-year path). No runtime probe authorized.

**Verdict: Repeatable Pass (source-derived); Economical Fail inside the scored horizon.** The block loop is bounded, deterministic and free of reachable throws, so a multi-year run can reach a terminal state. A grape block cannot produce cash in a 365-day season, and its capital and care cost are not recovered even at first bearing.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | Full perennial surface | source-verified |
| Registration / availability predicate | `M/A/E` / `*`; no state predicate | source-verified |
| Handler | `registry/perennial-blocks.ts` | source-verified |
| Engine mutation | Bounded block/structure/inventory/ledger writes | source-verified |
| Scheduler / Night caller | Injury stamp and structure wear only | source-verified |
| Persisted state | Block, structure, lot, ledger | source-verified |
| Observation / alert | Care/harvest/payback alerts | source-verified |
| Recovery action | Prune/thin/harvest/sell/remove | source-verified |
| Buyer / disposal gate | One sale outlet; paid disposal | source-verified |
| Ledger / NAV settlement | NAV-neutral establishment; care expense; harvest inventory; sale cash | source-verified |
| Exact source symbols | `PERENNIAL_PROFILES.grape`, `PERENNIAL_RUN_HORIZON_YEARS`, `perennialBlockFactor`, `harvestBlock`, `sellPerennialFruitLot`, `MAX_BLOCK_YIELD_HISTORY`, `FRUIT_DISPOSAL_COST_CENTS` | source-verified |
| Evidence class | source-verified | — |

## Repeatability

- All collections are bounded: one block per field, `yieldHistory` ≤ 4 (`MAX_BLOCK_YIELD_HISTORY`), one lot per field-year (`FRUIT-<fieldId>-<year>`), one structure per block (`PERENNIAL-<fieldId>`), one prune per dormant season and one thin per year.
- Every mutation checks before it writes; rejections return the caller's state, so repeated invalid calls cannot grow state.
- The only reachable throw in this path would be `consumeInventoryQuantity` overdraw, and the sale/disposal pass the lot's own `quantity`, so `quantity − lot.quantity > 1e-9` cannot trigger.
- A 365/730/1095-day run is a bounded loop of phase ticks; the block adds no timer or unbounded queue. No harness fault is expected from this path (source-derived; not executed).
- Determinism: the only draw is `uniform(seed,'agronomy.yield_noise',day,phase,0)` keyed by year/day/field, so the same seed and calls replay identically.

## Economics (1 acre, open_center, source arithmetic)

| Item | Value |
|---|---|
| Establishment capital | 2,200,000¢ cash (the block structure carries the same value on NAV) |
| First-year cash need | 2,200,000 + care: 2,254,000¢ with one prune + one thin, up to 2,282,000¢ if both dormant openings and the thin are done |
| Establishment ledger | debit `equipment` 2,200,000 / credit cash |
| Annual care (prune + thin) | 28,000 + 26,000 = 54,000¢ |
| Annual structure wear | 0.5%/month × 12 = 6% → 132,000¢ NAV write-down |
| First bearing year (age 3) gross lot | ~7,336 lb × 80 = 586,880¢ at factor 0.917 |
| First bearing year net of care + wear | 586,880 − 54,000 − 132,000 = 400,880¢ |
| Simple payback after first bearing | 2,200,000 / 400,880 ≈ 5.5 more years (about 8.5 years total, ignoring biennial dips) |
| 365-day scored result | Zero grape revenue; NAV change = −care −wear (structure still carried at resale) |

- The `thin` cost has no settlement benefit at target load (gate 3), so 26,000¢/acre/year is pure expense if obeyed.
- The 365-day run cannot harvest: bearing age is 3 and the block starts in year 0. The 730-day run ends at age 2. Only a 1,095-day run reaches the first harvest.
- The only opening field is 40 acres, so a 1-acre example is illustrative; the real establishment is `40 × 2,200,000 = 88,000,000¢` against 10,000,000¢ cash + 5,000,000¢ operating line.
- Owner labour is unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`), so the harvest's 3 owner hours add no cash cost; the economic figure is conservative in capital but optimistic in unpaid labour.
- Support cost is low (2–4 owner hours per action, no machinery or work order); the problem is capital and time, not harness burden.

## Gate-specific notes

- Terminal state: a state-injected run that holds the block and does nothing else still reaches day 365 with the structure on NAV; no fault.
- The only plausible multi-year failure is cash exhaustion after establishment+care, which is the intended bankruptcy path, not a harness fault.
- The block's payback is disclosed before commitment by `get_perennial_profiles` and `get_perennial_status`; no in-horizon monetization is claimed anywhere.
