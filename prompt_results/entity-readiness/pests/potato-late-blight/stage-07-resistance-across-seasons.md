# Stage 7 — Resistance across seasons

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `resistanceFactorAfterSpray`, `fieldMoaResistance`, `sprayResistanceDecision`, `projectResistanceTrajectory` exported; `get_field_status`/scouting publish resistance. |
| Reachable | Pass | `fieldMoaResistance` called from agronomy tick, spray gate, scouting, invariants, observe-alerts. |
| Executed | Pass | Completed `spray_field` work orders carry product id + `modeOfAction`; `fieldMoaResistance` replays them in completion order across prior and current years. |
| Effective | Pass | Resistance lowers `fieldPestQuality` reset efficacy (`:1078–1082`), gates further sprays at 0.9 (`field-work-resistance.ts#25`), and is visible in scouting. |
| Observable/recoverable | Pass | `resistance`, `resistanceLimit`, `resistanceVisiblePressure`, `fieldMoaResistance` alerts with `scout_field` enabling tool. |
| Settled/durable | Pass | Derived from persisted work orders; `assertStateInvariants` recomputes from the same history (`state/invariants.ts#714`). |
| Repeatable/economical | Pass | Streak resets at year boundaries only for the *streak*, not the accumulated per-mode factor; full-rate rotated modes stay neutral. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Resistance constants | `application-constraints.ts#RESISTANCE_SAME_MODE_TRIP=2` (`:1774`), `#RESISTANCE_UNDERDOSE_INCREMENT=0.15` (`:1777`), tank-mix conflict `+0.05` (`:1804`); `#resistanceFactorAfterSpray` (`:1785–1806`) clamps 0..1 | source-verified |
| Live compounding from completed sprays | `agronomy.ts#fieldMoaResistance` (`:623–732`): prior-year orders (`:628–675`) and current-year orders (`:676–726`) call `resistanceFactorAfterSpray` with `sameModeStreak`; mechanical weed passes reduce accumulated factors (`:645`, `:692`); peak returned (`:727–731`) | source-verified |
| Year boundary persists resistance, resets streak | `agronomy.ts#priorYearSpraysByMode` (`:628`) and per-year resets `lastPriorMode`, `priorStreak` at `:640–644`; the `resistance` map is retained across the boundary | source-verified |
| Mode of action stored at booking | `field-work-resistance.ts#withRecordedSprayMode` (`:37–70`) stamps `modeOfAction` on the `spray_field` effect from `sprayer-hygiene.ts#productMode` | source-verified |
| Spray gate blocks extreme resistance | `field-work-resistance.ts#SPRAY_RESISTANCE_GATE=0.9` (`:25`), `#sprayResistanceDecision:31`, used by `#sprayThresholdBlock:256` → `RESISTANCE_LIMIT`; `scout_field.invoke` publishes `resistanceLimit` (`field-work.ts#777`, `#989`) | source-verified |
| Resistance reduces efficacy in quality | `agronomy.ts#fieldPestQuality:1078–1082`: `efficacy = max(0.5, 1 - clamp(resistance,0,0.5)) * clamp(sprayEfficacy)`; `Math.min(0.5, fieldMoaResistance(...))` passed at `:1713` | source-verified |
| Spatial path uses the same helper | `spatial-nutrients-spray-health.ts#860` calls `resistanceFactorAfterSpray` directly | source-verified |
| Projection stays advisory | `pests.ts#projectResistanceTrajectory` (`:1294–1329`) has no production caller; `agronomy.ts#priorYearResistanceAdvisory` reports an advisory reason when label metadata is absent (documented `lat.md/precision-agronomy.md#Pest pressure`) | source-verified |
| Invariant re-derivation | `state/invariants.ts#714` uses `fieldMoaResistance(state.workOrders, field.id)` | source-verified |

## Complete trace

- **Public tool / action and schema:** `spray_field` (closed schema with `tankMixIds`, rate, product, `strict`), `scout_field` and read-only `get_field_status`/`get_pest_advisory` views. No separate resistance mutation tool — resistance is a consequence of completed sprays.
- **Registration and availability predicate:** `get_field_status` phase `*`; spray/scout as in stage 5/1; no hidden state.
- **Handler / engine mutation:** spray booking stores product/rate/stage/`modeOfAction`/tank mix on the work order; completion applies the spray; resistance is reconstructed from the persisted order history rather than stored as a mutable counter.
- **Scheduler/Night caller:** `fieldMoaResistance` is called inside the agronomy tick (`agronomy.ts#1713`), at spray booking (`field-work-resistance.ts#32`), in scouting (`field-work.ts#777`), in observe-alerts (`observe-alerts.ts#2555`, `#4010`) and in the invariant hub (`invariants.ts#714`).
- **Persisted state / invariants:** `workOrders[].effectData.modeOfAction`, `underDosed`/`tankMixConflict` flags from `sprayResistanceFlags`; `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`/`resistanceStampAfterPass` are a separate weed-tool path (`crop-operations.ts#211`) not the blight authority.
- **Observation / alert:** scouting returns `resistance`, `resistanceLimit`, `resistanceVisiblePressure = scoutingVisibleResistance(...)` (`field-work.ts#990`); `observe-alerts.ts#2561` emits a persisted same-mode resistance alert with `enablingTool: scout_field`.
- **Ledger / NAV settlement:** no direct ledger posting for resistance; it changes realised quality/grade through `fieldPestQuality` and thus lot value → NAV, and it can refuse a future priced spray.
- **Exact source symbols:** `application-constraints.ts#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP`, `#RESISTANCE_UNDERDOSE_INCREMENT`; `agronomy.ts#fieldMoaResistance`, `#priorYearSpraysByMode`, `#fieldPestQuality`; `field-work-resistance.ts#withRecordedSprayMode`, `#sprayResistanceDecision`; `pests.ts#projectResistanceTrajectory`.

## Resolved since prior audit

The prior "advisory-only resistance" premise is resolved: `fieldMoaResistance` compounds real per-mode resistance from completed work orders and persists across the year boundary; `projectResistanceTrajectory` remains a hypothetical multi-season calculator and is correctly not credited. Do not re-report the resolved item.

## Findings

None for this stage. A potato-specific caveat remains: because PLB-02 blocks all beneficial releases on potato and resistance only tracks chemistry modes, rotation is the sole available resistance-management lever for this entity.
