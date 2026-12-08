# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F-M1 (Medium) — Storage-type-driven quality decay is effectively inert

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` quality line (`:798-804`).
- **Why:** A quality point is lost only when `roll < dailyLossRate`, and `dailyLossRate` is the daily mass-loss fraction (`monthlyLossPct/100/30`): ~0.00133 for a field stack and ~0.00017 for a barn. Over a 365-day horizon the expected quality loss from storage type is ~0.5 points (field) and ~0.06 (barn), so the documented "quality downgrade from persisted moisture and storage type" is almost never observed except when heating applies `-2`/night. The storage choice barely changes quality.
- **Exact fix:** Use a quality-specific hazard, e.g. `qualityHazard = monthlyLossPct/100/30` scaled up to a per-day probability, or compare `roll` against `1 - (1 - monthlyQualityLoss) ** (1/30)` with a separate `monthlyQualityLossPct` per storage kind; keep the heating penalty.
- **Positive regression scenario:** A field-stack lot held 30 days at safe moisture must lose at least one quality point with high probability, and more than the same lot in a barn.
- **Negative regression scenario:** A barn lot held one day must not lose quality.
- **Re-verified (enhancement pass):** unchanged at `forage.ts:712-714` (`moistureMultiplier`, `dailyLossRate`) and `:798-804` (`roll < dailyLossRate ? 1 : 0`); `FORAGE_STORAGE` is still barn 0.5 / field 4 / bag 1.5 / bunker 2.5 monthly loss (`forage-constants.ts:7-12`) (source-verified). Fix valid.
- **Improved fix (scope):** the same per-night floor that makes this roll rare also makes small-lot mass loss zero (see NEW-02); a shared `spoilageDraw` helper that accumulates the fractional remainder per lot would fix both the quality hazard and the mass-loss quantization in one place.

## F-L2 (Low) — Ordinary forage spoilage bypasses the ledger

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`:727-730`); contrast the combustion posting (`:762-781`).
- **Why:** Mass loss calls `consumeInventoryQuantity` but posts no `losses`/`inventory` entry, so the ledger's inventory account overstates physical inventory; only combustion is posted. NAV reads `state.inventory`, so the score is right while the ledger is not.
- **Exact fix:** Post `losses` debit / `inventory` credit for `lossKg * lot.valueCentsPerKg`, once per lot per night, using the same guarded path as combustion.
- **Positive regression scenario:** After a spoilage night, the inventory account balance must fall by the same cents as the lot value.
- **Negative regression scenario:** A zero-loss night must post nothing.
- **Re-verified (enhancement pass):** the mass-loss branch still only calls `consumeInventoryQuantity` (`forage.ts:727-729`), while combustion still posts the balanced `losses`/`inventory` entry (`:762-781`) (source-verified). Fix valid; before adding the posting, confirm no consumer derives inventory value from the ledger `inventory` account (otherwise the reduction double-counts against `state.inventory`).

## F-L3 (Low) — Moisture threshold differs between the two spoilage paths

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts:712` (`> 22`) vs `src/farmbench/engine/crop-quality.ts:1339` (`>= 22`).
- **Why:** A bale at exactly 22% moisture gets the wet multiplier in one path and not the other, so the two owners disagree about the same persisted lot.
- **Exact fix:** Share one named constant and predicate (e.g. `isHighMoistureForage(pct)`) used by both.
- **Positive regression scenario:** A 22.0% lot must get the same multiplier from both paths.
- **Negative regression scenario:** A 21.9% lot must get no multiplier in either.
- **Re-verified (enhancement pass):** `forage.ts:712` still uses `lot.moisturePct > 22` and `crop-quality.ts:1339` still uses `(quality.moisturePct ?? 0) >= 22` (source-verified). Fix valid.

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) — Wet-bale heating/unsaleable branch is unreachable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`:798`, `:810`) vs `#baleForage` (`:922-924`); also `#forageLotSaleBlockReason` (`:340-346`) and `#haySiloHeatingRisk` (`:309-323`).
- **Why:** `baleForage` refuses any windrow at or above `WET_BALING_SEVERE_MOISTURE_PCT` (`:922-924`), and the lot's moisture is stamped once from that windrow (`:1086`) and never changed by `advanceForageNight`. The heating predicate is `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (`:798`), and the sale guards use `>=` (`:342`) and `>` (`:320`). For every lot the only mint path can produce, these conditions are therefore false: the `-2`/night heating penalty, `heatingRisk`, `unsaleable` and the severe-moisture sale refusal are dead code.
- **Fix:** decide which side owns the boundary: either refuse baling only strictly above the severe gate so a bale at exactly the gate can heat, or delete the dead heating/sale-guard branch and document that severe moisture is refused at baling. Add a test that a bale just below the gate carries combustion risk but never `heatingRisk`.
- **Positive regression:** a lot at the severe gate (whatever the chosen policy) produces the documented outcome: refused at baling, or heated at Night and sale-blocked.
- **Negative regression:** a safe-moisture lot keeps `heatingRisk: false`, no `-2` quality penalty and no sale block, exactly as today.

## NEW-02 (Low, source-verified) — Per-night floored mass loss makes small lots immune to spoilage

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`:720-726`).
- **Why:** `lossKg = floor(trackedKg * dailyLossRate)` discards the fraction every night. With barn `dailyLossRate = 0.5/100/30 ~= 0.000167`, a barn lot under 6,000 kg loses 0 kg per night forever; bag under ~2,000 kg, bunker under ~1,200 kg and field under ~750 kg are likewise immune. The `Math.floor` is deliberate for integer inventory, but there is no remainder carry, so expected loss does not converge to the documented monthly band for small lots.
- **Fix:** carry a per-lot fractional remainder (or use deterministic stochastic rounding on the existing `forage.spoilage` stream) and apply `floor(accrued)` each night; keep the lot/inventory quantities integral.
- **Positive regression:** a 1,000 kg barn lot loses ~0.17 kg/day on average and ~5 kg over 30 days instead of 0.
- **Negative regression:** a large lot (> 1/rate kg) keeps today's integer loss path and a zero-loss night posts nothing.

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| F-M1 | Medium | Confirmed |
| F-L2 | Low | Confirmed |
| F-L3 | Low | Confirmed |
| NEW-01 | - | New (Low): heating/unsaleable branch unreachable |
| NEW-02 | - | New (Low): floored mass loss makes small lots immune |

Counts: confirmed 3, corrected 0, invalidated 0, new 2.
