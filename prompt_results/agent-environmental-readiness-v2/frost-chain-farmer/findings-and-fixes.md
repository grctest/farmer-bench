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
- **Re-verified:** planting gate reads regional `dailyWeather(seed, day).tMinC` plus only the structure buffer (`registry-work-order-planting.ts:122-143`, `protected-cultivation.ts:118-124`); harvest gate and `advanceWaterOpsNight` do the same (`registry-work-order-harvest.ts:516-544`, `water-operations.ts:438-449`); kill uses field-local `frostKillMinC = min(localWeather.tMinC, frostFloorC)` from the microclimate profile (`agronomy-field-weather.ts:136-150`, `agronomy.ts:1842-1849`) (source-verified).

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
- **Re-verified:** `frostProtectionOutcome` still returns `min(1, 0.5 + lift)` = 0.85 (forecast <= 0) or 0.7 (`water-rights.ts:1335-1348`), the arm resolves to a survival guard (`water-operations.ts:442-459`), and the kill path still adds `FROST_GUARD_BUFFER_C = 3` (`water-operations.ts:61`, `agronomy.ts:1847-1849`) (source-verified). The survival factor also applies on nights with no frost because it is stamped whenever a guard resolved (`agronomy.ts:1830-1839`).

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
- **Re-verified:** all three harvest call sites still call `frostHarvestGate` directly with `protectedBufferC: frostBufferC(field)` (`registry-work-order-harvest.ts:537-544`, `:878-883`, `registry-work-orders.ts:682-686`), and the delegate/parity assert lives at `water-operations.ts:718-750` (source-verified). `info-advice.ts:140` also calls the raw gate, though it is advisory rather than settlement.

## FR-04 [Medium] Two frost-tender crop lists can drift

- **Where:** `src/farmbench/engine/weather.ts:49-56` versus
  `src/farmbench/engine/water-rights.ts:1163-1204`.
- **Evidence:** the weather list has 5 crops; the water-rights list has ~13
  (including oats, barley, ornamentals, perennials).
- **Impact:** A crop can be gated at planting and not at harvest (or vice
  versa).
- **Fix:** Import the single exported list in `weather.ts`.
- **Re-verified:** `weather.ts:49-56` still declares a private 5-crop list, while `water-rights.ts:1202-1204` derives `FROST_TENDER_CROPS` from `FROST_CROP_HARDINESS_C` keys (source-verified). `water-rights.ts` does not import `weather.ts`, so the suggested direction does not create a cycle; a shared leaf module would still be cleaner.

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
- **Re-verified:** `armFrostProtection` still checks only field/day/cash/capacity (`water-operations.ts:322-381`), and `protectedCropFor` still treats `cropId === undefined` as protected (`:442-443`) (source-verified).

## [INVALIDATED] FR-06 [Medium] Harvest quality risk may not reach price

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:570-573, 619-623`.
- **Evidence:** `frostQualityRisk` is stamped on the work-order effect; a static
  read did not confirm every settlement consumer prices it.
- **Impact:** If only recorded, the harvest gate is advisory.
- **Fix:** Trace the risk to grade/price settlement and add a test asserting an
  overridden frost harvest lowers realised price.
- Reason: frost quality risk is priced at settlement. `frostQualityRisk` is read from the harvest effect and folded into `frostFactor = 1 - frostQualityRisk` (`crop-completion-harvest.ts:1187-1191`), which multiplies `settledValueFactor` (`:1254-1266`), and the lot price is `base_price * settledValueFactor` (`:1358`; `market-sale-paths.ts:646-647`). The proposed test is still worth adding, but the "only recorded" risk is no longer present.

## FR-07 [Medium] Perennial blocks skipped by the planting/protection reads

- **Where:** `src/farmbench/tools/registry/water-operations.ts:130-132`,
  planting assessment crop id.
- **Evidence:** eligibility uses `field?.cropStand?.cropId`; block-only fields
  have no `cropStand`.
- **Fix:** Resolve `cropStand?.cropId ?? perennialBlock?.cropId`.
- **Re-verified:** the tool passes `field?.cropStand?.cropId` (`tools/registry/water-operations.ts:129-132`, `:143-147`), and `frostProtectionEligibility` rejects an undefined crop id (`water-rights.ts:1316-1323`) (source-verified).

## FR-08 [Low] Arming capacity only discoverable by failure

- **Where:** `src/farmbench/engine/water-operations.ts:366-378`.
- **Evidence:** `CAPACITY_EXCEEDED` is returned only on over-arming.
- **Fix:** Expose remaining capacity in the orientation read.
- **Re-verified:** `MAX_FROST_ARMS_PER_NIGHT = 4` is enforced at `water-operations.ts:366-378`, and capacity is returned only in arm results (`:405-412`) (source-verified).

---

## Enhancement pass summary

- Confirmed: FR-01, FR-02, FR-03, FR-04, FR-05, FR-07, FR-08 (7)
- Corrected: none (0)
- Invalidated: FR-06 (frost quality risk reaches lot price) (1)
- New: none (0)
- Runtime not re-probed: the realised economic effect of one armed night on `--seed 1`.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FR-01 | High | OPEN | Gates and arming still read regional `dailyWeather(...).tMinC` (`registry-work-order-planting.ts:124-136`, `registry-work-order-harvest.ts:517-543`, `water-operations.ts:438-449`) while kill uses field-local `frostKillMinC` (`agronomy-field-weather.ts:146-154`); the harvest-gate subset overlaps `field-microclimate-farmer#H1`, but the planting and arming sites have no canonical report. No register fix. |
| FR-02 | High | OPEN | `frostProtectionOutcome` still caps survival at 0.85/0.7 (`water-rights.ts:1335-1348`) and the guard still adds `FROST_GUARD_BUFFER_C = 3` (`agronomy.ts:1847-1849`); the survival factor applies even on frost-free nights (`:1830-1839`); no register fix. |
| FR-03 | High | DUPLICATE `prompt_results/entity-readiness/water/frost-and-winterisation#FW-01` | Same dead parity delegate: live sites call `frostHarvestGate` directly (`registry-work-order-harvest.ts:537-544`, `:878-883`, `registry-work-orders.ts:682-686`). |
| FR-04 | Medium | DUPLICATE `prompt_results/agent-readiness-v6/planting-window-farmer#P28-01` | Same duplicate tender authority: `weather.ts:49-56` private 5-crop list versus `water-rights.ts:1202-1204`. |
| FR-05 | Medium | DUPLICATE `prompt_results/entity-readiness/water/frost-and-winterisation#FW-03` | Same lenient engine default: `armFrostProtection` validates only field/day/cash and `protectedCropFor` treats undefined `cropId` as protected (`water-operations.ts:442-443`). |
| FR-07 | Medium | OPEN | The tool still passes only `field?.cropStand?.cropId` (`tools/registry/water-operations.ts:129-147`), so block-only fields remain invisible to frost eligibility; no canonical id. |
| FR-08 | Low | OPEN | Remaining arming capacity is still returned only in arm results (`water-operations.ts:366-412`), not in the orientation read; no register fix. |
<!-- closure-pass:end -->
