# Stage 4 — Drying

Question: does the agent burn fuel to hit target moisture?

## What works

- **source-verified** `estimateDrying` conserves dry matter
  (`output = qty × (100 − moisture)/(100 − target)`) and `dryerBatchFuelGallons` sizes fuel from the
  batch and moisture removed; `planDryerBatch` caps a window at 500 bu/h × 10 h = 5,000 bu
  (`drying.ts:460-509`, `:1095-1188`, `:371-389`).
- **source-verified** `dry_batch` and the Night dryer controller record batches on `dryingBatches`,
  post fuel and the commercial fee behind `dryerBatchOnceKey`, and `dryGrainLot` resets the loss
  share, moves the moisture copy, restarts the aging clock and drops stale aeration equilibrium
  (`drying.ts:788-967`; `storage.ts:1392-1479`; `automation-effects.ts:907-999`).
- **source-verified** aeration itself posts a fan-cost `utilities`/`cash` entry per call
  (`drying.ts:2197-2209`), so moving moisture via ambient air is not free in cash.

## Gaps

- **source-verified (High, AHA-01)** the dryer's air temperature is a persisted setting with no
  writer: `effectiveDryingAirTempC` reads `state.dryer.airTemperatureC` (`drying.ts:1920-1928`) and
  the only readers are `automation-effects.ts:834` and a dashboard observation
  (`src/_elysia/.../observation.ts:4187`); `DryerAssetState` declares the field
  (`state/types.ts:562-572`) and the invariant validates it (`invariants-extra.ts:1248-1251`), but no
  tool writes it. With no setting the fallback is exactly `MAX_DRYING_AIR_TEMP_C` = 60
  (`drying.ts:1893`, `:1925`), so the generic heat path can never exceed its onset. For dry beans,
  however, the batch uses `cropHeatDamageShare` against the 35 C ceiling
  (`drying.ts:1902`, `:1908-1912`, `:1956-1977`; `storage.ts:1257-1271`), so every bean batch is
  heat-docked at 60 C with **no action to lower the temperature**. The Night controller has the same
  trap and does not disclose the heat share in its note (`automation-effects.ts:834-837`,
  `:849-855`, `:942-947`, `:992-997`). The invariant band (-50..150, `invariants-extra.ts:1248-1251`)
  also disagrees with the 0..120 clamp in `effectiveDryingAirTempC`.
- **source-verified (Medium, AHA-07)** `estimateDrying` computes `dryingHours` from the provisional
  500 bu/h capacity (`drying.ts:480-482`), while the live batch plans hours from the persisted
  dryer capacity (`storage.ts:1234`, `:1257-1264`; `drying.ts:1124-1133`). `dry_batch` returns
  `...dried.estimate` **and** the plan fields in the same object (`storage.ts:1452-1478`), so two
  different `dryingHours` can appear, and the heat share is computed from the plan hours.
- **source-verified (Medium, AHA-02)** aeration and drying are independent paths: aeration can
  rewet a lot the dryer just dried, the dryer drops the aeration equilibrium while aeration can
  re-stamp it, and nothing coordinates or warns (`drying.ts:840-852`, `:2188-2227`).
- **source-verified (Medium, AHA-12)** the aeration fan rate is a private handler constant
  (`storage.ts:269`, `AERATION_FAN_COST_CENTS_PER_HOUR` = 120) rather than a machinery/catalog
  authority; it is not published in the tool result as a rate and not registered as provisional.
- **source-verified (Low, AHA-01/AHA-16)** `manage_storage` exposes no `set_drying_temp` action;
  an unknown action falls through `estimateStorage` and is rejected with an `allowed` list that
  does not mention it (`storage.ts:2107-2121`, `:2356-2403`).
- **source-verified (Low, residual from the previous stage 4)** on a capacity-limited batch the heat
  haircut applies only to the accepted bushels and the overflow keeps its full value
  (`storage.ts:1571-1601`), so repeatedly overflowing carries no extra penalty beyond the wet
  remainder; this is a design gap rather than a broken invariant.

## Fix

- Add `manage_storage action=set_drying_temp` writing a validated setpoint through the persisted
  dryer, gated by `maxDryingAirTempCForCrop`; default the persisted temperature to the crop ceiling
  and refuse (or loudly warn) when effective air exceeds it.
- Make `estimateDrying` accept the live dryer capacity (or stop returning its `dryingHours` beside
  the plan's).
- Refuse aeration when it would raise lot moisture, and expire/clear the aeration target on every
  dryer batch (already done) and after a bounded number of days.
- Move the fan rate into a published machinery/provisional authority and echo it in the result.
