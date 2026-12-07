# Frost-chain farmer — findings and fixes

Severity: **Critical** blocks the audit goal, **High** materially misleads or
unbalances, **Medium** limits fidelity, **Low** polish.

Summary: 0 Critical, 3 High, 4 Medium, 1 Low.

---

## FR-01 [High] Gates and protection use regional weather; stand kill uses field-local frost

- **Where:** planting gate `src/farmbench/tools/registry-work-order-planting.ts:124-136`;
  harvest gate `src/farmbench/tools/registry-work-order-harvest.ts:517-543`;
  protection resolution `src/farmbench/engine/water-operations.ts:438-449`;
  kill `src/farmbench/engine/agronomy-field-weather.ts:146-154` and
  `agronomy.ts:1842-1856`.
- **Evidence:** the gates and `advanceWaterOpsNight` call
  `dailyWeather(seed, day).tMinC`; the kill path uses
  `min(localWeather.tMinC, frostFloorC)` with the pocket offset.
- **Impact:** The agent can pass a gate and still be killed, or arm protection
  that resolves against the wrong temperature. Decisions and outcomes disagree.
- **Fix:** Thread the field-local frost temperature (`frostKillMinC`) into the
  planting gate, harvest gate and `advanceWaterOpsNight`.

## FR-02 [High] Protection benefit is opaque and double-counted

- **Where:** `src/farmbench/engine/water-rights.ts:1335-1348`
  (`frostProtectionOutcome`), `src/farmbench/engine/water-operations.ts:445-451`,
  `src/farmbench/engine/agronomy.ts:1824-1849`.
- **Evidence:** survival is `min(1, 0.5 + lift)` = 0.85/0.7 (never 1), applied as
  a `thermalQuality` multiplier, *and* the guard adds `FROST_GUARD_BUFFER_C = 3`
  to the kill threshold.
- **Impact:** The agent cannot compute the value of an 18,000 c arm, and a mild
  night still loses 15–30%.
- **Fix:** Publish a single benefit model (buffer or survival), cap at 1 for a
  frost-free night, and document it.

## FR-03 [High] Live harvest path bypasses the parity-pinned delegate

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:537-543, 878-882`;
  `src/farmbench/tools/registry-work-orders.ts:682-685`; delegate
  `src/farmbench/engine/water-operations.ts:718-750`.
- **Evidence:** call sites invoke `frostHarvestGate` directly with
  `protectedBufferC: frostBufferC(field)`, never `frostHarvestGateForField`, so
  `assertFrostHarvestGateParity` never runs.
- **Impact:** The documented [Critical] caveat ("call sites call without the
  buffer") is stale for the buffer, but the parity guarantee is still absent, and
  perennial-block handling in the delegate is skipped.
- **Fix:** Call `frostHarvestGateForField(field, forecast, override)` at every
  site.

## FR-04 [Medium] Two frost-tender crop lists can drift

- **Where:** `src/farmbench/engine/weather.ts:49-56` versus
  `src/farmbench/engine/water-rights.ts:1163-1204`.
- **Evidence:** the weather list has 5 crops; the water-rights list has ~13
  (including oats, barley, ornamentals, perennials).
- **Impact:** A crop can be gated at planting and not at harvest (or vice
  versa).
- **Fix:** Import the single exported list in `weather.ts`.

## FR-05 [Medium] `armFrostProtection` has no internal eligibility guard

- **Where:** `src/farmbench/engine/water-operations.ts:322-414`, resolution at
  `:442-449`.
- **Evidence:** the exported engine function validates field/day/cash only; the
  tool wrapper checks eligibility. `protectedCropFor` returns `true` when
  `arm.cropId` is `undefined`.
- **Impact:** A direct caller can pay 18,000 c for a guard on a bare field and
  still receive a survival guard.
- **Fix:** Move the eligibility check into the engine function and treat
  undefined `cropId` as not protected.

## FR-06 [Medium] Harvest quality risk may not reach price

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:570-573, 619-623`.
- **Evidence:** `frostQualityRisk` is stamped on the work-order effect; a static
  read did not confirm every settlement consumer prices it.
- **Impact:** If only recorded, the harvest gate is advisory.
- **Fix:** Trace the risk to grade/price settlement and add a test asserting an
  overridden frost harvest lowers realised price.

## FR-07 [Medium] Perennial blocks skipped by the planting/protection reads

- **Where:** `src/farmbench/tools/registry/water-operations.ts:130-132`,
  planting assessment crop id.
- **Evidence:** eligibility uses `field?.cropStand?.cropId`; block-only fields
  have no `cropStand`.
- **Fix:** Resolve `cropStand?.cropId ?? perennialBlock?.cropId`.

## FR-08 [Low] Arming capacity only discoverable by failure

- **Where:** `src/farmbench/engine/water-operations.ts:366-378`.
- **Evidence:** `CAPACITY_EXCEEDED` is returned only on over-arming.
- **Fix:** Expose remaining capacity in the orientation read.
