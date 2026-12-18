# Stage 7 — Resistance across seasons (`waterhemp`)

**Verdict: fully functional (source-verified; magnitude not runtime-probed).** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** pass, **S** pass, **P** n/a.
Evidence class: **source-verified**; no runtime probe.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 7.1 | `resistanceFactorAfterSpray` applies +0.15 under-dose, `0.1×(streak−2+1)` at `RESISTANCE_SAME_MODE_TRIP = 2`, +0.05 tank-mix conflict, clamped 0..1 | source-verified | `application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` (1774), `#RESISTANCE_UNDERDOSE_INCREMENT` (1777), `#resistanceFactorAfterSpray` (1785–1806) |
| 7.2 | It is live in whole-field agronomy: `fieldMoaResistance` rebuilds from completed spray work orders in completion order, resets the same-mode streak at year boundaries, and mechanical weed passes reduce accumulated pressure | source-verified | `agronomy.ts#fieldMoaResistance` (623–732), `MECHANICAL_RESISTANCE_RELIEF_PER_PASS` (496), calls at 669, 720 |
| 7.3 | It is live on the zoned spray settlement path (per-zone `resistanceByMoa`) | source-verified | `spatial-nutrients-spray-health.ts:854–879` |
| 7.4 | `fieldMoaResistance` feeds both the live quality haircut and the spray booking gate | source-verified | `agronomy.ts:1713` (`Math.min(0.5, fieldMoaResistance(...))` into `fieldPestQuality`); `field-work-resistance.ts#sprayResistanceDecision` (31–34), gate at 0.9 |
| 7.5 | Resistance persists across the year boundary because `clockAtTick(lastProgressTick)` supplies `yearIndex`; prior-year orders are replayed before current-year orders | source-verified | `agronomy.ts#priorYearSpraysByMode` (531–580), `#fieldMoaResistance` (628–726) |
| 7.6 | `projectResistanceTrajectory` remains advisory-only; no production caller | source-verified | `pests.ts#projectResistanceTrajectory` (1294–1329); caller census stage 3 |
| 7.7 | State invariant bounds computed resistance to 0..1 each tick | source-verified | `state/invariants.ts#assertFieldChemicalState` (714–717) |

## Complete trace

- **Public tool/action and schema**: `spray_field` stamps `modeOfAction` on the effect (`field-work-resistance.ts#withRecordedSprayMode`, 37–70); `scout_field` publishes `resistance`/`resistanceVisiblePressure` (`field-work.ts:988–993`). [source-verified]
- **Registration and availability predicate**: no separate resistance tool; `spray_field` M/A/E single registration. [source-verified]
- **Handler**: `createSprayWorkOrder` records `modeOfAction` through `withRecordedSprayMode`; `field-work-resistance.ts#sprayResistanceDecision` reads `fieldMoaResistance`. [source-verified]
- **Engine mutation**: resistance is not stored as a scalar field; it is *derived* from the persisted work-order history each tick. The zoned path stores `zone.resistanceByMoa`. [source-verified]
- **Scheduler/Night caller**: `agronomy.ts:1713` per-tick; `state/invariants.ts:714` per tick; spray gate at booking. [source-verified]
- **Persisted state and invariants**: completed spray work orders carry `effectData.rateLPerAcre`, `tankMixIds`, `modeOfAction`, `lastProgressTick`; `assertFieldChemicalState` bounds derived resistance. [source-verified]
- **Observation/alert**: `observe-alerts.ts:4006–4047` publishes `sprayResistance.sameModeResistance` and `lastSpray` with `basis:'persisted-state'`; `weedManagementAlerts` raises `WEED_RESISTANCE_BUILDING`/`WEED_RESISTANCE_LIMIT` with `enablingTool:'scout_field'` (2555–2570). [source-verified]
- **Ledger/NAV settlement**: resistance does not post cash directly; it lowers `fieldPestQuality` efficacy reset (`agronomy.ts:1078–1082`) and can block further chemistry, which changes yield/lot value. [source-verified]

## Waterhemp-specific conclusion

Repeated same-mode herbicide passes on corn/corn_early/soybean persist a real penalty underdose/trip/tank-mix math and are visible after a pass; mechanical weeding can erode it by 0.1 per pass. The advisory `projectResistanceTrajectory` is correctly not credited. No finding; a fixed-seed multi-year resistance carryover measurement is out of scope and not claimed (stage 11).

No stage-7 finding.
