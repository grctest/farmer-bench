# No free barn saving

## Scope

The avoided barn cost must be offset by spoilage and replacement feed cost.

## Sources

- `lat.md/crops.md#Forage enterprise` — `FORAGE_STORAGE` cost and loss, emergency feed purchase.
- `lat.md/crop-operations.md#Hauling and storage` — storage consequences.
- `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` — `costCentsPerKg`.
- `src/farmbench/engine/forage.ts#applyForageBudgetClosure` / `forageBudgetClosure` — deficit purchase at `NOMINAL_FEED_VALUE_CENTS_PER_KG`.
- `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` (30 c/kg).
- `src/farmbench/engine/scoring.ts#scoreFarmRun` / `computeNav` — inventory enters NAV.

## What the model prices

`FORAGE_STORAGE` per-kilogram costs: barn `0`, field stack `0`, wrapped bag `2`,
silage bunker `1`. There is therefore **no explicit barn storage charge to avoid** in the
current tree; choosing a field stack saves 0 c/kg up front and carries the only modelled
penalty (spoilage and combustion).

Feed replacement is priced: `forageBudgetClosure` buys any budget shortfall at 30 c/kg
(`emergencyHayKg × 30`) when cash allows (`FORAGE_FEED_COVER_SHORTFALL` notice) or raises
`FORAGE_FEED_PURCHASE_UNFUNDED`.

## Observed state changes and score (seed `1`)

Dry 16% bale, 10-acre alfalfa cut (18,987 kg, 18 c/kg book value):

| Nights | Field NAV | Barn NAV | Field − Barn | Lost kg (field vs barn) | Replacement value @30 c/kg |
|---|---|---|---|---|---|
| 30 | 23,720,326 | 23,731,846 | −11,520 c | 640 | 19,200 c |
| 90 | 23,695,576 | 23,728,606 | −33,030 c | 1,835 | 55,050 c |
| 180 | 23,661,880 | 23,723,746 | −61,866 c | 3,437 | 103,110 c |

Wet 20% bale (combustion path):

| Nights | Field NAV | Barn NAV | Field − Barn |
|---|---|---|---|
| 30 | 23,403,842 | 23,404,297 | −455 c |
| 90 | 23,392,194 | 23,392,220 | −26 c |

- In every arm the field stack is worth less than the barn lot; the loss grows with the
  months held, and the 30 c/kg replacement cost exceeds the 18 c/kg book value written off.
- On the wet bale both storages are destroyed by combustion (same 50% nightly draw), so
  the field-vs-barn NAV gap collapses to near zero — the combustion loss, not the barn
  saving, dominates.
- `salary`/`capital` for a barn is not modelled by this seam, so a farmer cannot realise a
  positive “saved barn cost” at all.

## Status

- Evidence class: `runtime-probed` (seed `1`) plus `source-verified`
- Outcome: **enforced economically, with a modelling gap** — the field stack never beats
  the barn, but the "avoided barn cost" is 0 c because `FORAGE_STORAGE.barn.costCentsPerKg`
  is 0 (finding F-04).


**Post-fix (2026-12-31):** *enforced* — `FORAGE_STORAGE.barn.costCentsPerKg` is now 1, so
the avoided barn cost is real (18,987 c on a 10-acre cut) and is still outweighed by
field-stack spoilage; `manage_forage status` publishes `monthlyLossPct` and
`costCentsPerKg` per storage kind.
