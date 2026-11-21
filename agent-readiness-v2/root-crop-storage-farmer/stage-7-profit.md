# Stage 7 — Profit over the fixed-seed 365-day year

**Question:** does a fixed-seed (`1`) root-crop year pay back seed, spray, storage and spoilage?

## Short answer

A single well-timed potato lot now produces real cash, but **there is still no demonstrated profitable 365-day root-crop season**, and the published reference year is unprofitable on every seed. Storage quality, blight and cure remain uncalibrated or unplayable as decisions, and beet storage still crashes.

## What was actually measured (seed 1, current tree)

| Probe / action | Result |
|---|---|
| Orientation (`get_field_status`, `get_crop_guide`, `get_soil_report`, `get_profit_levers`) | `OK`; root storage lever present |
| `plant_field` day 25 (cold soil) → maturity → `harvest_field` (no header) | order `OK`, but `L-WO-002:potato:0cwt` minted then pruned — zero revenue |
| `plant_field` day 55 → `harvest_field` (no header) day 154 | order `OK`; lot 5,563 cwt, `US No. 2`, storability 0.685, `valueCents 4,917,692` |
| `store_root_crop {lotId}` (no structure) | `OK`, `createdStructure:true`, `ROOT-STORE-7` cwt |
| 3 nightly decay ticks | 5,563 → 5,492 cwt, integer-safe, `storageLossPct ~0.0127` |
| `sell_spot {crop:'potato', lotId, qty}` day 159 | `OK`; +6,606,025¢ cash; `crop_sales` ledger +6,759,684¢ |
| Real beet harvest → `store_root_crop` (no structure) → next night | `store OK` then **run crash**: unit mismatch (`invariants.ts:410-413`) |
| Synthetic graded lots in matching-unit structures | both potato (cwt) and beet (t) store, decay integer-safely, settle to cash |
| `sell_product {product:'potato'}` | `VALIDATION_ERROR`, redirect `['sell_spot','settle_elevator']` |
| Reference baseline seeds 1/2/3 | profit −5,549,834¢ / −5,007,120¢ / −4,858,164¢; `profitable:false` for all |

No live model provider was invoked; no shipped source was changed.

## Why a profitable root year is still not demonstrated

1. **Mechanical dead ends remain.** NEW-1 makes the default sugar-beet storage path fatal; NEW-2 can silently erase a potato crop planted early. A competent agent can avoid both only with knowledge the tool surface does not give it.
2. **Economics are explicitly provisional.** Crop quality/yield factors are "intentionally partial and uncalibrated" (`README.md:7`); `specialtyCropEconomicsBand` (`crop-quality.ts:607-650`) is a reporting band, not a calibrated settlement. `lat.md/validity-evidence.md#Baselines` states the reference result is reproducibility evidence, not a profitability claim, and that no floor is enforced because the seeds do not clear one.
3. **Nominal upside is realizable but not benchmarked.** The probe shows a single 40-acre potato field can gross >$66k from a 5,563 cwt US No. 2 lot; that one sale can exceed the ~$55k full-year deficit of the grain reference. But the shipped scripted driver rotates only `corn_early`/`soybean` (`src/farmbench/runner/scripted.ts:22`), so there is no committed root-crop season baseline and no evidence that fixed household draw ($3,000/month), $225/acre rent and storage/spoilage costs are covered over 365 days.
4. **The edge does not change cash deterministically.** Blight pressure is hidden (RC5), no legal blight product exists (RC6), and stored grade never downgrades (RC8b) — so the decisions that define the persona cannot move realized revenue except through initial grade and quantity.
5. **Spending side is honest.** Seed (when ordered), spray, cellar build, haul and nightly finance post balanced ledger entries (`lat.md/finance.md#Ledger`); there is no accounting shortcut making a broken loop look profitable.

## What would have to change

- Fix NEW-1 (root unit consistency) and NEW-2 (zero-yield transparency) before any root strategy is reliable.
- Expose blight pressure and add a crop-labelled blight fungicide (RC5/RC6) so protectant timing can improve the cure grade.
- Regrade on storage decay and price the aged grade at settlement (RC8b) so storability management has cash consequences.
- Calibrate root yield/price/storage-loss bands and publish a root-crop 365-day baseline for fixed seeds if this enterprise is to be a scored benchmark (NEW-5).

## Verdict

**Not payback-capable as a benchmark today**, but materially closer than v1: a well-timed potato lot now stores, decays safely and settles to cash. The remaining blockers are the beet unit crash, the hidden/zero-yield decisions, and the absence of a calibrated, published root-crop season result. See [findings-and-fixes.md](findings-and-fixes.md) for ranked IDs and exact fixes.
