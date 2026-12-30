# Gate 10 — Repeatable and economical

**Verdict: Partial (source-verified).** No harness fault is apparent on the success/refusal branches and a 730-day second season is reachable; the economic picture is calibrated to a provisional band and the stand-loss/disease mechanics that would make the second season differ are absent.

## Repeatability

- A second crop year is supported by `{yearIndex} → yearIndex + 1` and `age = yearIndex - establishedYearIndex + 1`: strawberry remains bearing in year 1 (age 2 ≥ 1) and `harvestBlock` admits a new `FRUIT-<field>-1` lot. The per-year guards reset because `yearIndex` changes, while field-level guards (`lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`) compare to the current year index.
- `yieldHistory` retains up to 4 entries, trimmed by `boundedYieldHistory`, so a multi-year replay stays bounded.
- Guards fail safely: `pruneBlock`/`thinFruit` re-validate window and cash before mutation; `removeBlock` requires the structure; `establishBlock` refuses occupied fields and insufficient cash.
- `record_block_yield` is advisory-only; it cannot inject a phantom harvest or consume the year's slot.
- No harness-fault class was found by inspection on the strawberry branches; the only throw-capable spots (`postLedgerEntry` zero amount) are pre-empted.

## Economics (source-derived, not probed)

- Establishment 600,000¢/ac (plus training cost factor); prune 12,000¢/ac; thin 18,000¢/ac.
- Bearing-year unhaircut ≈ 14,000 lb/ac × 110¢/lb × gradeFactor (1.54M¢/ac at US No. 1); provisional haircut 50% → ≈ 770k¢/ac gross before quality factor.
- Because the haircut is published only in the inherited `FAST_BEARING_PERENNIAL_PROVISIONAL` and constant `perennial-fast-bearing-yield-price`, the estimate is **unverified** (confidence `low`, plan estimate). A second season inherits the same `cropLoadPct` (75) and no natural load drift, so the per-acre revenue base is unchanged unless the agent re-thins or re-prunes.
- The economics are not calibrated quotes; they are plan estimates. They can support a positive gross margin at the profile level but the audit does not claim a probed profit.

## Missing multi-season consequence

- No stand loss, no disease build-up and no year-end skip marker (F-02/F-03) mean the second season is economically similar to the first unless the agent changed something. A 730-day run therefore does not test decomposition of the block beyond structure wear and the per-year care stamps.

**Evidence:** source-verified.
