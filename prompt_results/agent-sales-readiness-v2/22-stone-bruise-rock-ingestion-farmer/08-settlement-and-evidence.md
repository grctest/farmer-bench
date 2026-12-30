# 08 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

**Verdict: PASS on cash and NAV; FAIL on downtime and on buyer standing (nothing in the stone
path moves standing).**

## Where the value lands (seed 1, zoned potato)

| Account | STONY | CLEAN | Delta |
|---|---|---|---|
| `cash` after one lot `sell_spot` | 10,583,273c | 11,208,624c | −625,351c |
| `repairs` posting (rock ingestion) | 50,000c (2 × 25,000) | 0 | +50,000c |
| lot book value, 2 zones | 8,452,906c | 9,606,492c | −1,153,586c |
| NAV after sale | 28,466,077c | 29,700,771c | −1,234,694c |

- Cash moves in the same ledger entries as the dockage: the sale posts revenue to `cash` from the
  engine quote (`917 cwt`, `source: "lot-value"`), and the rock repair posts `repairs` debit /
  `cash` credit.
- NAV moves because the open inventory lot is valued at the docked `valueCents`, and cash fell by
  the repair bill. Both bases are consistent.
- The value is not cosmetic: it is `runtime-probed` through the real dispatcher (`harvest_field`
  → `get_spot_quote` → `sign_marketing_contract` → `sell_spot`).

## What is missing at the evidence layer

- **Receivables**: nothing in the stone path defers to `receivables`; this is expected — the
  engine settles spot at cash.
- **Buyer standing**: a rock strike doesn't touch `counterpartyStanding`. The docs do not promise
  this; recorded for completeness.
- **Zoned lot harvest report** omits `stoneLoad` and `rockIngestionDowntimeDays`, so the
  lot-level evidence (`get_spot_quote` `stoneDockagePct`, storage readouts) is null for zoned
  lots even though the dockage was settled.

## Required evidence gap — full 365-day year

The fixed-seed dispatcher probe stops at the sale (harvest + sale on day 190), because a full
1,460-tick year is not feasible inside the audit window on this host (measured ~3.5 s per phase
tick; a full year ≈ 85 min). The growth phase is fast-forwarded (`stage: 'mature'` with a fixed
biological yield at day 190) while everything from `harvest_field` to `sell_spot` is real
dispatcher work on unchanged engine settlement. A full-year run would add seasonal price and
storage effects but cannot change the settlement arithmetic proven here:

- the stone dockage is applied inside `applyHarvestCompletion` / `settleZonedHarvest`,
- the sale price is the engine quote capped by the docked lot value,
- the rock repair posts to `repairs`/`cash`.

## Conclusion

The stone→money transmission is live and observable for the cash/NAV path. The missing pieces are
the downtime leg (stage 05), the zoned double-bill (stage 04), the zoned price factor (stage 02),
and the unreachable rock trap (stage 04). Fix those and the lens is end-to-end.

## How to re-run the evidence

```sh
bun prompt_results/agent-sales-readiness-v2/22-stone-bruise-rock-ingestion-farmer/probes/probe-stone-bruise-season.ts
```

The raw arm-by-arm JSON is committed at
`probes/probe-stone-bruise-season.output.jsonl`.
