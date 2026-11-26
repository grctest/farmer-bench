# Stage 8 — Harvest timing: right, too early, too late

**Stage verdict: Partially functional.** Maturity-stage gating and the frost override
are live, and delay feeds `sugarBeetQuality`. The Sep 20–Nov 15 calendar window is not
enforced or published, sucrose/tare are not observable before booking the lifter, and
the frost gate uses today's weather rather than a forward forecast.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Window Sep 20–Nov 15, 75% root moisture, 10–30 d clamp | `sugar_beet.json:45-58`; `grain-handling.json:182-201` (`typical_harvest_moisture_pct` 75, holding 240–720 h) | source-verified | Exposed |
| Too early: maturity stage gate | `src/farmbench/tools/registry-work-order-harvest.ts:65-71` (`CROP_NOT_MATURE`) | source-verified | Effective |
| Too early: low sucrose/tare via delay | `crop-completion.ts#harvestDelayDays:838`; `crop-quality.ts#sugarBeetQuality:150-162` | source-verified | Effective |
| Too late: frost gate + override | `registry-work-order-harvest.ts:236-273`; `weather.ts#frostHarvestGate:1203-1239` (sugar beet in `FROST_TENDER_CROPS`) | source-verified | Effective |
| Moisture discount | `src/farmbench/engine/harvest.ts#moistureDiscountCents:136` used in preview `:538`; elevator moisture dockage in `elevator.ts:490` — grain-shaped, no root-grade path | source-verified | Effective (n/a for roots) |
| `estimateFieldHarvestMoisturePct` | `src/farmbench/engine/harvest-moisture.ts:30` used by preview `:269` and outlook tool `quotes.ts:966` | source-verified | Observable |
| Grade published before booking | **absent** — `get_field_status`/`get_quality_schedule`/`get_field_harvest_outlook` publish no sugar/tare | source-verified | Observable (fails) |
| Calendar window enforced | **absent** — only stage + frost gates; no `cropCalendarWindow` call in harvest tool | source-verified | Effective (fails) |

## Full trace

- **Public tool / action + schema**: `harvest_field` (`field_work`, `M/A`, args `fieldId|headerId|acres|cylinderConcaveMm|fanRpm|groundSpeedKph|maturityAtCut|trafficOverride|frostOverride|forecastMinC`) `registry-work-order-harvest.ts:60-304`; `get_field_harvest_outlook` (`observe`, `*`, `fieldId|maturityMoisturePct`) `quotes.ts:937-992`; `get_quality_schedule` (`markets`, `*`, `cropId|cumulativeQuality`) `quotes.ts:315-339`.
- **Registration / availability predicate**: `harvest_field` single entry `field-work.ts:375`; `maybeActivateCropWorkOrder` requires runnable machine/operator.
- **Handler**: `createHarvestWorkOrder` — maturity, trafficability, priced crop, pending-work, header, setting bounds, frost gate, effectData build, activation.
- **Engine mutation**: `effectData.frostQualityRisk` (`:271`) and `frostRiskFlag` on field (`:286`); completion applies `quality.valueFactor` from `sugarBeetQuality` (`crop-completion.ts:1138-1147`).
- **Scheduler / Night caller**: scheduler binds machine/operator; Night frost/hail events from weather system.
- **Persisted state + invariants**: `CropStand.stage/gddAccrued`, `FieldState.frostRiskFlag`, lot `moisturePct`.
- **Observation / alert**: frost risk returned with `warnings`, `requiresOverride`, enabling path; `get_field_harvest_outlook` shows grain moisture/test weight only.
- **Ledger / NAV settlement**: harvest lot value embeds grade/value factor; no cash yet.
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass |  |
| Executed | Pass |  |
| Effective | **Partial** | Delay/frost live; calendar window unenforced (SB-07). |
| Observable/recoverable | **Fail** | No sugar/tare/grade preview; frost uses today's weather (SB-01, SB-07). |
| Settled/durable | Pass |  |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-01**, **SB-07**, **SB-02** (lifter at booking).
