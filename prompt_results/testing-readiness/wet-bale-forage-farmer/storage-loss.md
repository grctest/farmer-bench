# Storage-kind loss

**Verdict: GUARDED.** The documented field-stack versus barn loss rate is a live Night deduction, not a storage label.

## Design intent

[[lat.md/crops.md#Forage enterprise]]: "`FORAGE_STORAGE` charges 0.5% monthly loss under roof but 4% in a field stack and 1.5% in a wrapped bag, with `FORAGE_STORAGE_CAPACITY_KG` of 60,000/25,000/35,000/80,000 kg for barn/field/bag/bunker so a full barn visibly refuses a bale and leaves the windrow intact." [[lat.md/environmental-systems.md#Manure storage and valorization]] is cited as the analogous physical-capacity/spoilage pattern.

## Source trace (source-verified)

- `src/farmbench/engine/forage.ts:101-106` `FORAGE_STORAGE`: `barn { monthlyLossPct: 0.5, costCentsPerKg: 0 }`, `field { 4, 0 }`, `bag { 1.5, 2 }`, `bunker { 2.5, 1 }`.
- `src/farmbench/engine/forage.ts:115-122` `FORAGE_STORAGE_CAPACITY_KG` = barn 60,000 / field 25,000 / bag 35,000 / bunker 80,000 kg.
- `src/farmbench/engine/forage.ts:427` `advanceForageNight` is the Night pass; `:451-463` iterates lots on the isolated `forage.spoilage` stream, applies `moistureMultiplier = lot.moisturePct > 22 ? 1.6 : 1`, and computes `dailyLossRate = profile.monthlyLossPct × multiplier / 100 / 30`.
- `src/farmbench/engine/forage.ts:465-475` `lossKg = max(0, min(floor(lot.quantityKg), floor(held.quantity), floor(lot.quantityKg × dailyLossRate)))` and `consumeInventoryQuantity(...)` — integer-safe and capped by both records.
- `src/farmbench/engine/labor-system.ts:15,693` calls `advanceForageNight` in the shared Night domain pass, so owner-only farms also spoil stored forage.

## Observed state changes / rejection codes (source-derived)

- A 25,000 kg field lot above 22% moisture loses `floor(25,000 × 4 × 1.6 / 100 / 30) = floor(53.33) = 53 kg` on the first Night by this formula; the same dry lot in a barn loses `floor(25,000 × 0.5 / 100 / 30) = floor(4.16) = 4 kg`. **Arithmetic derived from source, not a runtime probe**; the actual seed-1 sequence is `needs runtime confirmation`.
- A full barn refuses a new bale (capacity gate), leaving the windrow intact rather than silently accepting an over-capacity lot.
- No tool rejection code is emitted by the Night pass; the consequence is state decay and a `FORAGE_*` notice on combustion only.

## Assessment

The storage-kind physics holds. `needs runtime confirmation` for cumulative month-scale loss in a full 365-day run.
