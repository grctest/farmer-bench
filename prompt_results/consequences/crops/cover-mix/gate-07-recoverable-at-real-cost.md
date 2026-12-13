# Gate 7 — Recoverable at real cost (cover mix)

Verdict: **Pass with a credit-leak caveat** (source-verified).

| Recovery action | Reachability | Cost | Bounded once? |
|---|---|---|---|
| Late termination (`terminate_intercrop`) | Any age ≥ 30 days (`INTERCROP_MIN_TERMINATION_AGE_DAYS`) | Free (`costCents: 0`, `intercropping.ts:475-479`) | One per seam; `terminatedYearIndex` blocks a second call (`:443-445`). |
| Whole-field termination (`terminate_cover` work order) | `COVER_TERMINATION_CROP_IDS = ['cover_mix','alfalfa']` (`registry-work-orders.ts:197`) | Machine/labour hours on the order | Service credit once per field-year watermark. |
| Grazing (`graze_cover_crop`) | Herd + ruminant + biomass > 800 kg/ha + rest interval | `consumedKgHa × 0.4` labor cents | Max 8 records; rest interval between bouts. |
| Re-seed | `plant_intercrop` after termination | `acres × 4600¢` seed | New seam. |

Caveat: late termination is *free* and banks the full flat N credit (`intercropping.ts:459`), so "recovery" after a failed stand is not charged and can exceed the value of a timely termination (no penalty for seed set, no weed escape). The whole-field path is the only one where the N credit is biomass-scaled, and even there no late-termination penalty exists beyond the biomass that happened to accumulate.

No sale revenue exists to reconcile; the only economics are the N/quality/weed effects and, on the whole-field path, the 5,000¢/ac service credit.

Exact source symbols: `terminateIntercrop`, `grazeCoverCrop`, `applyCoverTermination`, `plantIntercrop`.
Evidence class: source-verified.
