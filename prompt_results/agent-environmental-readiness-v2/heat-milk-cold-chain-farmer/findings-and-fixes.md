# Findings and fixes - heat and the milk cold chain

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked; one earlier item (MC-05) no longer reproduces.

Summary: **1 High, 6 Medium, 3 Low**.

## MC-10 - The night-emergency cooler path fabricates and multiplies the dump loss

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/labor.ts#resolve_night_emergency`
  (`1790-1827`), `src/farmbench/engine/labour-management.ts#resolveNightEmergency`
  (`273-326`, default at `291-295`), `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents`
  (`1394-1421`)
- Why: the handler calls `resolveNightEmergency` without a `loss`, so
  `productLostUnits` defaults to `1`. It then loops over every dairy herd,
  posts a 1-unit loss per herd, and zeroes each herd's whole `productUnits`.
  The real held milk is destroyed but only one placeholder unit per herd is
  valued, charged once per dairy herd regardless of which herd was milked, and
  the `herdId` argument is ignored on this path.
- Exact fix: pass each herd's real held units into the loss settlement, honour
  `herdId` (or settle each herd's own units once), and use the shared
  once-key `bulk-milk-dump:<herd>:<year>:<day>`.
- Regression, positive: a cooler emergency removes and values exactly the held
  milk of the affected herd once.
- Regression, negative: with two dairy herds, the loss posts twice only if both
  actually held milk; no herd is wiped without a valued loss.

## MC-01 - Partial dump removes no held milk; the discount is recoverable

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`
  (`473-533`, `526`), `src/farmbench/engine/livestock-tick.ts` finalize
  (`1781`), `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`1269-1279`)
- Why: at `0 < dumpShare < 1` only new production is throttled; held units
  stay whole and the sale discount is evaluated at sale time, so a tank that
  cools before sale recovers the "dumped" share.
- Exact fix: at Night reduce `productUnits` by `dumpShare` and write down the
  value under the shared once-key; keep full-dump zeroing as the
  `dumpShare = 1` case.
- Regression, positive: a 50% dump halves held units and posts half the value
  loss; a later sale cannot recover it.
- Regression, negative: a cool tank leaves units untouched, and a full dump is
  never double-removed.

## MC-02 - Ambient is the daily maximum in every phase

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick.ts` (`1528-1536`,
  `ambientC: runWx.tMaxC`), `src/farmbench/engine/weather.ts#DailyWeather`
- Why: the tank warms toward the day's maximum at Night and dawn, when real
  ambient is much cooler; warming and production loss are overstated outside
  the afternoon.
- Exact fix: pass a phase-aware ambient
  (`tMinC + (tMaxC - tMinC) * diurnalWeight(phase)`) or resolve an hourly curve
  from existing normals.
- Regression, positive: Night warming is lower than afternoon warming on the
  same day.
- Regression, negative: the cooler-failure rise is unchanged by the ambient
  curve.

## MC-03 - A healthy default cooler cannot hold the target in summer

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (`209-250`),
  `#COOLER_DEFAULT_CAPACITY_C_PER_TICK` (`260`),
  `#TANK_PASSIVE_CONDUCTIVITY` (`199`)
- Why: at 30 C ambient the passive gain is 3.24 C/tick against 1.5 C/tick
  default removal, so the tank reaches the 9 C full-dump line in roughly four
  ticks without paid service. The serviced cooler is the intended lever, but
  there is no passive mitigation and no warning band before the tank is warm.
- Exact fix: clamp passive gain to cooler capacity while the cooler works
  (failure keeps its rise), or add a shade/insulation upgrade, plus a 3.5 C
  pre-warm alert.
- Regression, positive: on a 30 C day a working default cooler holds at or
  below 4 C.
- Regression, negative: with a failed cooler the tank still rises 3 C/tick.

## MC-06 - The binary milking gate bypasses the graded dump discount

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/dairy-operations.ts#milkAndBlock` (`786-843`)
  vs `#tankDumpShare` (`642-655`), sale gate
  `registry-livestock-sales.ts:1008-1040, 1269-1279`
- Why: `milkAndBlock` refuses any tank above 4 C, while the tank and sale paths
  grade the loss. For a live dairy herd a 4.1 C tank (dump share ~0.02) is
  refused with `COOLER_FAILURE` instead of selling at the graded discount, so
  the graded branch is unreachable in that range and the published `dumpShare`
  disagrees with the gate.
- Exact fix: use the same graded share at the milking/sale gate and reserve
  `COOLER_FAILURE` for a full dump.
- Regression, positive: a 4.1 C tank sells at 98% with the discount recorded.
- Regression, negative: a 9 C tank is still refused, and SCC/withdrawal blocks
  are unchanged.

## MC-07 - No action ends an active cooler-failure event

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock.ts` (`393-397`),
  `src/farmbench/tools/registry/animal-care.ts` `cool_tank` (`1991-2022`) and
  `service_cooler` (`2023-2062`), `src/farmbench/engine/dairy-operations.ts#nextTankTempC`
  (`237-244`)
- Why: the event's active window drives `coolerFailure`; no paid action
  modifies `state.events`, and removal is zero while the event is active, so
  service cannot stop the rise and `cool_tank` only resets the temperature
  until the next tick.
- Exact fix: have `service_cooler` resolve the active `cooler_failure` event
  (or add a `servicedTick` suppressing the failure rise) and expose it.
- Regression, positive: servicing during a failure stops the failure rise on
  the next tick.
- Regression, negative: servicing does not remove other events or refund the
  retainer.

## MC-09 - Two dump paths can double-post the same milk loss

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick.ts` (`632-659`),
  `src/farmbench/tools/registry/labor.ts` (`1790-1827`)
- Why: both paths post a dumped-milk loss and zero dairy units with no shared
  once-key.
- Exact fix: one settlement owner keyed
  `bulk-milk-dump:<herd>:<year>:<day>` used by both paths (main fix in MC-10).
- Regression, positive: one loss posting per herd-day regardless of call order.
- Regression, negative: a second, distinct dump day still posts.

## MC-04 - The dump notice reads pre-settlement product units

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick.ts` (`613-621` vs `1725-1783`)
- Why: the notice is built from `updated.productUnits` before the final herd
  applies the Night zeroing.
- Exact fix: build the notice from the finalized herd.
- Regression, positive: a full dump notice reports zero held units.
- Regression, negative: a partial dump notice still reports the held units.

## MC-08 - The profit lens is a proxy, not a settled run

- Severity: Low
- Evidence class: source-verified (static-patch lens)
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts#lotLens`
  (`592-607`) and the `heat-milk-cold-chain-farmer` registration
  (`910-916`)
- Why: the lens compares static milk-lot patches, not a 365-day NAV comparison
  of managed vs unmanaged cold chains.
- Exact fix: add a fixed-seed reference run asserting the signed NAV
  difference.
- Regression, positive: the lens fails if cold-chain management stops paying.
- Regression, negative: unrelated lenses are unchanged.

## MC-11 - The dairy status read gives no enabling tool when the target is missed

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/animal-care.ts` `get_dairy_status`
  (`2292-2340`)
- Why: `holdsTarget: false` and `dumpShare > 0` are published without a
  `service_cooler`/`cool_tank` hint; `enablingTool` only covers withdrawal and
  antibiotic cases.
- Exact fix: add the mitigation enabling tool when `!holdsTarget` or
  `dumpShare > 0`.
- Regression, positive: a warm tank read includes the cooling action.
- Regression, negative: a healthy tank read is unchanged.

## Prior-run reconciliation

- MC-05 (`holdsTarget` ignoring condition/thermostat) **no longer reproduces**:
  `get_dairy_status` now reads the cooler through `coolerForHerdWithTank`
  (`animal-care.ts:1920-1934`), which applies tank condition and thermostat
  lapse.
- The prompt note "`headWeightedTankTempC` has no live caller" is stale:
  `bulkTankObservation` calls it and is used by the observation, the sale gate
  and `get_dairy_status` (`dairy-operations.ts:515-528`,
  `observe-views.ts:3487, 4686`, `registry-livestock-sales.ts:944`,
  `animal-care.ts:1934`). The status dump share is therefore graded, not
  binary; the binary gate that remains is `milkAndBlock` (MC-06).
- MC-01, MC-02, MC-03, MC-04, MC-06, MC-07, MC-08 and MC-09 still reproduce.
  MC-10 and MC-11 are new in this audit.
