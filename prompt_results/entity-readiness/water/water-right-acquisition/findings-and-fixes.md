# Findings and fixes — water-right acquisition

Re-derived from commit `04d291f4c`.

## WATER-A — High [source-verified] — free default right/well bypasses acquisition

- Where: `src/farmbench/engine/water-rights.ts#ensureFieldWater` → `#defaultRight` (25 ML) / `#defaultWell` (3,000 LPM, 100 condition).
- Why: an irrigable parcel can irrigate without buying a catalog source (prompt DW-01/RS-02).
- Fix: require a purchased right or make the default small/expiring.
- Positive regression: no purchase → `NO_WATER_RIGHT`.
- Negative regression: a purchased right keeps its catalog limit.

## WATER-B — Medium [source-verified] — re-purchase resets annual usage

- Where: `#acquireWaterRight` (`usedMl: 0`, same id replaced).
- Fix: preserve usage or refuse a second purchase.
- Positive regression: usage cannot be reset.
- Negative regression: a first purchase starts at zero.

## WATER-C — Medium [source-verified] — surface drought availability not applied to a held right

- Where: `catalog/water.ts#waterSourceDroughtAvailability` at selection; no use in feasibility/settlement.
- Fix: apply availability in feasibility and settlement from persisted source terms.
- Positive regression: severe drought refuses the surface right.
- Negative regression: the well keeps its 25% cut.

## WATER-D — Medium [source-verified] — expiry/acres not observable before they bite

- Where: `ensureFieldWater` expiry return; budget view omits expiry.
- Fix: publish expiry/acres with a deadline alert.
- Positive regression: an expiring right raises a deadline.
- Negative regression: a valid right shows no alert.

## Low notes

- Energy cost is economically small at the published rates (IEW-02).
- `yield.ts#waterStressFactor` is advisory; `soil.ts#waterStress` is live.
- WF-01: an `acres` argument on some water tools is a no-op because the right uses `field.acres`; schema drift only.

## Resolved / not re-reported

- RESOLVED-5/6: capacity clamp (`IRRIGATION_CAPACITY_CLAMPED`) and ignored caller tariff overrides are disclosed.
- WF-02: bounded setbacks feed the acquisition gate.

## Economics

Not verifiable: no authorized fixed-seed run.
