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

## F-L2 (Low) — Ordinary forage spoilage bypasses the ledger

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`:727-730`); contrast the combustion posting (`:762-781`).
- **Why:** Mass loss calls `consumeInventoryQuantity` but posts no `losses`/`inventory` entry, so the ledger's inventory account overstates physical inventory; only combustion is posted. NAV reads `state.inventory`, so the score is right while the ledger is not.
- **Exact fix:** Post `losses` debit / `inventory` credit for `lossKg * lot.valueCentsPerKg`, once per lot per night, using the same guarded path as combustion.
- **Positive regression scenario:** After a spoilage night, the inventory account balance must fall by the same cents as the lot value.
- **Negative regression scenario:** A zero-loss night must post nothing.

## F-L3 (Low) — Moisture threshold differs between the two spoilage paths

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts:712` (`> 22`) vs `src/farmbench/engine/crop-quality.ts:1339` (`>= 22`).
- **Why:** A bale at exactly 22% moisture gets the wet multiplier in one path and not the other, so the two owners disagree about the same persisted lot.
- **Exact fix:** Share one named constant and predicate (e.g. `isHighMoistureForage(pct)`) used by both.
- **Positive regression scenario:** A 22.0% lot must get the same multiplier from both paths.
- **Negative regression scenario:** A 21.9% lot must get no multiplier in either.
