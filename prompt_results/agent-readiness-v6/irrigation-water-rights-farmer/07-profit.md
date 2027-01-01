# Stage 7 — Profit

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** can a recorded 365-day irrigated year pay for rights, pumping, service, frost
protection and winterisation, and avoid enough stress loss to be worth it? Separate technical
support from persona economics, repeat a second irrigation cycle, and verify terminal water,
ledger, NAV and invariants rather than inferring profit from a reference farm.

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard` (opening cash 10,000,000 c); opening = default `buildStartingState`
(40-ac `home_place_40` lease, field `F-001` with two opening strip zones + `gridRef`);
horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Cost stack (rights) | `buy_water_right` | `waterToolEntries` 104, `M/A/E` | inline | 282,000 c (80 ML river surface right, 420 LPM, 40 ac, 1 yr) or 117,500 c (25 ML domestic 150 LPM) | n/a | `water.rights[]` | `get_water_status` | debit `land`, credit `cash`; NAV residual 40,000 c (`40 × 1,000`) | `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/engine/water-rights.ts#acquireWaterRight`; `src/farmbench/engine/scoring.ts#waterRightCapitalCents` | source-verified (arithmetic) |
| Cost stack (pumping) | `irrigate_field` completion | `fieldWorkToolEntries` 15.1, `M/A/E` | `applyIrrigateCompletion` | energy = `ML × (energy_kwh_per_ml / 0.65) × tariff`; river 80 ML at 0.9 kWh/ML × 11 c/kWh ≈ **1,218 c/yr**; default 25 ML ≈ 608 c/yr | scheduler completion | `utilities` debit | `projectedEnergyCostCents` | debit `utilities`, credit `cash` | `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents`, `#irrigationVolumeLitres` | source-verified (arithmetic) |
| Cost stack (service / frost / winter) | `manage_water_ops`, `inspect_pivot`, `test_well`, `winterise_irrigation` | as in stages 2-5 | as in stages 2-5 | pivot service 6,000 c; well test 25,000 c; frost arm 18,000 c/night; winterise 6,000 c/yr; burst repair 65,000 c | Night burst writer | `pivotUniformityPct`, `waterOps.frostArms`, `winterisedYearIndex`, `burstUntilDay` | `BURST_PIPE`, `FROST_PROTECTION_RESULT` | `repairs` / `crop_protection` / `utilities` debits | `src/farmbench/engine/water-operations.ts`; `src/farmbench/engine/water-rights.ts` | source-verified |
| Avoided stress loss | (agronomy tick) | no tool | `etDeficitYieldFactor` | Ky stack: corn flowering `VT_R1` is the highest calibrated Ky (1.5 stage weight); a 494 mm river right can cover the ~500 mm corn requirement in a normal year, up to 2.80 mm/day of reliable well capacity | `createAgronomySystem` | `cumulativeQuality` → `harvestedYield` → lot quantity | `waterStressKyStage`, `etDeficitFactor` | yield → `crop_sales` on sale | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`; `src/farmbench/engine/agronomy.ts` | source-verified (mechanism only) |
| Terminal state / invariants | `get_nav_breakdown`, `get_water_status`, `get_observation` | reads | scoring + invariants | `scoreFarmRun`; `assertStateInvariants` each tick | Night + scoring | `water.rights[].usedMl`, `irrigationEvents`, ledger balanced, `waterRights` NAV bucket | `get_nav_breakdown` `basisLabels` | `profitCents = terminal − opening` on holding or forced basis | `src/farmbench/engine/scoring.ts`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Second cycle | repeat `buy_water_right` + `irrigate_field` in year 1 | same tools | `normalizeWater` resets `usedMl` at the crop-year boundary; expired right returns `WATER_RIGHT_EXPIRED` on the order gate; re-buying writes the same `WR-`/`WELL-` ids | n/a | `ensureFieldWater`/`normalizeWater` | `usedMl` reset only for a new `lastIrrigationYearIndex`; `expiresYearIndex` gate | `WATER_RIGHT_EXPIRED` notice names `buy_water_right` | re-buy costs again | `src/farmbench/engine/water-rights.ts#normalizeWater`, `#ensureFieldWater`; `src/farmbench/engine/water-rights.ts#WATER_RIGHT_EXPIRED_CODE` | source-verified |

## Economics from source arithmetic (not a demonstrated result)

- **Right cost is the dominant line.** On the opening 40-ac field, one year of `river_surface_right`
  costs **282,000 c** for 80 ML (494 mm) and 315 LPM reliable flow (2.80 mm/day). The alternative
  `domestic_well` costs **117,500 c** for 25 ML (154 mm) and 138 LPM (1.23 mm/day). Buying water
  is a multi-year decision because the ledger debits the whole price to `land` (not re-scored)
  while NAV credits only the flat `40 × 1,000 = 40,000 c` residual — i.e. the river right is
  capital-destructive by ~242,000 c (86% of the spend) in year 1 unless the yield benefit clears
  that gap, and the domestic well by ~77,500 c (66%).
- **Pumping energy is trivial.** 80 ML at the catalog rate is ≈1,218 c/yr; it does not change the
  decision.
- **Winterisation is priced to be taken.** 6,000 c avoids a 65,000 c burst and 21 days of
  disabled irrigation; a single avoided burst pays for ten winterisations.
- **Frost protection is an option, not a baseline.** 18,000 c per night with a bounded +0.2/+0.35
  survival lift; only worth arming when the forecast is genuinely near a tender crop's hardiness.
- **Pivot service / test well**: pivot service is 6,000 c for up to +8 uniformity; well test is
  dead spend (**IRR-05**), and pivot service is unreachable from a degraded state without caller
  invention (**IRR-06**).
- **The opening grants a free 25 ML default right** for the `home_yard` parcel, so an agent that
  never buys a right still has 154 mm on 40 acres — the "irrigation-first" edge starts with a
  latent right, not from zero.
- **Caveat:** corn at 200 bu/ac × 40 ac × 460 c/bu ≈ 3.68M c gross (reference figure, not a
  demonstrated yield). Even a small percentage yield recovery from avoiding a flowering ET deficit
  can dwarf the 282,000 c right cost — which is precisely why the missing metering in IRR-01 and
  the 2.25× amplification in IRR-02 make the *current* economics undefined rather than attractive.

## Stage verdict and technical vs economic separation

- **Technical support (audit-time, 2026-12-29)**: the un-zoned settlement path, frost/winter loop
  and NAV/ledger reconciliation existed; the default zoned opening field bypassed all water
  accounting (**IRR-01**, Critical). **Remediated 2026-12-31:** IRR-01..IRR-11 are implemented and
  verified — see [findings-and-fixes.md](findings-and-fixes.md) § Implementation status.
- **Economic result**: **not demonstrated**. No fixed-seed 365-day dispatcher run was performed
  (operator authorization not supplied). Generic reference-run profitability is negative on seeds
  1-3 and does not speak to this persona. Source arithmetic bounds the cost stack but cannot prove
  that a season turns a profit.
- **Second cycle**: the annual reset (`normalizeWater`) and expiry gate exist, but because water
  use is not recorded on the default zoned field (**IRR-01**), a second cycle cannot be verified
  until that is fixed. Terminal water/ledger/NAV invariants (`assertWater`,
  `assertStateInvariants`) are structurally sound on the un-zoned path.

**Blocker**: no runtime probe authorization; all economic statements above are
`source-verified` arithmetic, not `runtime-probed` evidence.
