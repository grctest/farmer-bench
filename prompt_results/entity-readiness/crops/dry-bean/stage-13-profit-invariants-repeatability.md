# Stage 13 - Profit, invariants and repeatability

**Verdict: Partially functional.** Rotation memory and the shared Sclerotinia penalty are durable and the sale loop repeats safely, but economic viability is **not established** and the seed SKU price alone exceeds the crop's gross ceiling (DRY-02).

## Claim under test

Reconcile a fixed-seed 365-day dry-bean year through seed (105,000 seeds/ac), 40 lb/ac N, lime, protection, fuel, drying below 35 C, freight, insurance and custom work, then through the graded sale, receivables, inventory and NAV. The 2,000 lb/ac x 35 c/lb ($700/ac) full-yield figure is a stale illustration, not realised revenue. Repeat a second season on a three-year rotation to prove Sclerotinia memory and the sunflower penalty, and prove guard paths fail safely.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Fixed-seed 365-day reconciliation | **Not performed** | Source-only audit; no runtime probe, provider or test suite | - |
| Opening economics | Committed artifact | `docs/reference/scripted-year-baseline.json` - scripted driver unprofitable on seeds 1-3 | committed-artifact |
| Seed cost vs gross | **Cost exceeds gross** | `seed-dry_bean` 1 c/seed x 105,000 = 105,000 c/ac = $1,050/ac; catalog gross at the ceiling is 2,000 lb x 35 c = $700/ac (DRY-02) | source-verified |
| Three-year rotation durable | Live | `ROTATION_INTERVAL_YEARS.dry_bean = 3`; four-season history; consecutive penalty | source-verified |
| Sunflower Sclerotinia penalty durable | Live | Host-group pressure persists in field history; harvest branch on the whole-field path | source-verified |
| Second-season inventory safety | Live | Zoned lot id includes `-Y${yearIndex}`; whole-field `L-<order>`; invariant uniqueness | source-verified |
| Guard: late planting | Safe | Priced slope + void factor after day 170 | source-verified |
| Guard: wet harvest | Safe | 22% refusal, sample cap, moisture dock; but no drying remedy (DRY-01) | source-verified |
| Guard: overheated dryer | Unverifiable | The 35 C ceiling path is unreachable for lb lots (DRY-01) | source-verified |
| Guard: hot bin | Safe | Silo heating notice/loss, storage-sensitive shrink, bin mixing, mycotoxin; aeration available | source-verified |

## Finding

**DRY-02 (High) - the seed SKU price exceeds the crop's gross ceiling.** `catalog/data/products/seed.json` prices `seed-dry_bean` at 1 c/seed (integer-cent floor), and the 105,000 seeds/ac rate therefore costs $1,050/ac. The catalog yield ceiling is 2,000 lb/ac at 35 c/lb = $700/ac. The economics floor (`FLOOR_PRICED_SEED_COST_SHARE`, 10%) would be $70/ac. The note on the SKU says the price is provisional pending bulk-bag calibration, but until it is calibrated the entity is economically impossible on its own published numbers.

## Notes

- Technical support: the crop is playable on the whole-field path; the default zoned path loses quality and Sclerotinia pricing, and the wet-storage loop has no drying remedy.
- Economic result: not established; DRY-02 is a structural blocker independent of weather or management.
