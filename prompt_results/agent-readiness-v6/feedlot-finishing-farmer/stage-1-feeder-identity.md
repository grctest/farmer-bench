# Stage 1 — Feeder identity

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buy_livestock` one registry entry in `tools/livestock/livestock.ts:99` (source-verified) |
| Reachable | Pass | Needs a catalog species, positive integer head within species and housing caps, sufficient cash (source-verified) |
| Executed | Pass | `buyLivestock` posts `cash` credit / inventory debit and writes a herd with engine-derived age and weight (source-verified) |
| Effective | Pass | `FEEDLOT_PURCHASE_WEIGHT_KG = 380` (`livestock-growth.ts:45`); feedlot age from `max(WEAN_MIN_AGE_DAYS['feedlot'], ageFromWeightDays('feedlot',380))`, never from caller (source-verified) |
| Observable/recoverable | Pass | `ignoredPurchaseArgs` (`ageDays`, `adult`, `bred`, `daysSinceBirth`, `sows`) returned as `ignoredArgs` (source-verified) |
| Settled/durable | Pass | `assertLivestock` bounds herd ids/head; catalog price `purchase_price_cents_per_head = 120000` (source-verified) |
| Repeatable/economical | Pass | A second batch can be bought in a later phase within the species cap (source-verified) |

## Trace

`buyLivestock` (`registry-livestock-sales.ts:1403`) canonicalises the species, rejects bees, enforces `HERD_MIN_CAPACITY_CAPS`/`HERD_CAPACITY_CAPS`, housing headroom and cash. `ignoredPurchaseArgs` (`:1512`) and the feedlot age derivation (`:1532-1542`) explicitly prevent a caller from supplying `ageDays`, `adult`, `bred`, `daysSinceBirth` or a heavier opening weight; purchase weight is the shared constant. No runtime probe was run.
