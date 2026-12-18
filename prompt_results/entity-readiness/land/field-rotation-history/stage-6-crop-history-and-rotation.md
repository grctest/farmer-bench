# Stage 6 — Crop history and rotation memory (field history)

**Verdict: Partially functional** [source-verified]. Runtime not re-probed. The rotation memory is live and changes the next stand, but the consecutive-crop penalty is applied twice on zoned fields (FH-A) and the zoned planting preview omits the legume credit (FH-E).

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_status` publishes the four-season memory; rotation helpers exported via `public/engine.ts`. |
| Reachable | Pass | `plant_field` / zoned planting read `plantingRotationQuality` before booking. |
| Executed | Pass | `rotationAcceptance` and `plantingRotationQuality` run in the booking handler; agronomy settlement applies factors. |
| Effective | **Fail (FH-A, FH-E)** | Intended factor is multiplied twice on zoned fields; legume quality credit missing from zoned preview. |
| Observable/recoverable | Partial | Field-level memory and pathogen pressure published; per-zone breakdown not (FH-C). Strict policy gives `ROTATION_REJECTED` with enabling tool. |
| Settled/durable | Pass | Factors consume persisted `fieldHistory`/`zoneHistories`; bounds in invariants. |
| Repeatable/economical | Partial (technical) | Four-season memory persists and drops oldest; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `withFieldHistory` last 4 seasons | `field-history.ts:24-46` | source-verified | Year-authoritative |
| `cropHistorySequence` / `yearsSinceHistoryCrop` | `field-history.ts:102-126` | source-verified | Oldest-first sequence; null on new ground |
| `rotationAcceptance` 0.12·gap, 0.04/yr cap 0.15, floor 0.7 | `field-history.ts:149-210` (`:185-200`) | source-verified | `accepted:true` unless strict-policy reasons (`:201-209`) |
| `rotationDiversityIndex` 0..1 or undefined empty | `field-history.ts:214-225` | source-verified | Monoculture 0, all-distinct 1 |
| `plantingRotationQuality` | `field-history.ts:638-657` | source-verified | Zoned branch uses acre-weighted factor only |
| `ROTATION_INTERVAL_YEARS` | `crop-quality.ts:1680-1696` | source-verified | corn 1, potato/sugar_beet/dry_bean/alfalfa 3, canola/sunflower 2, cover_mix 0 |
| Consecutive corn penalised; legume credit | `crop-quality.ts#refinedRotationQualityFactor:643-678`; `field-history.ts#legumePredecessorQualityCredit:72-85`; N credit `crop-zones.ts#legumeNCreditForCrop` (live at `crop-zone-commit.ts:644`, `crop-completion-harvest.ts:842`) | source-verified | Credit +2% quality and catalog N credit |
| Double application on zoned fields | `agronomy.ts:2038-2046` | source-verified | **FH-A** |
| Competing single-application path | `spatial/grid-tick.ts:978-983` | source-verified | Uses refined factor only |
| Agent-facing factor vs settled factor | `registry-work-order-planting.ts:1537/1570,2112/2123` vs `agronomy.ts:2038` | source-verified | 0.96 published vs ~0.93 settled for one-year corn-on-corn |

## Complete trace

- **Public tool/action & schema:** `plant_field` / zoned planting (`rotationPolicy` `advisory|strict`, `cropId`, `fieldId`, zone ids); `check_rotation` is a *paddock* rotation tool (`registry/housing.ts:1142`) — not the crop-history authority; `get_field_status` read-back.
- **Registration & availability predicate:** planting work-order tools in `registry-work-order-planting.ts`, phase/domain/cash/seed gates; strict policy is caller-supplied via `rotationPolicy`.
- **Handler:** strict verdict at `:1509-1535`; `plantingRotationQuality` at `:1537` (whole field) and `:2112` (zoned) feeds `seedQuality` at `:1570`/`:2123`.
- **Engine mutation:** stand `initialQuality`/`seedQuality` at planting; `cropQuality.managementQuality` in agronomy tick.
- **Scheduler/Night caller:** agronomy tick writes `managementQuality` (`agronomy.ts:2035-2053`); grid tick writes `fieldManagementQuality` (`grid-tick.ts:978-983`).
- **Persisted state & invariants:** `fieldHistory`/`zoneHistories`; `assertHistoryAndGradedLots`.
- **Observation/alert:** `get_field_status.fieldHistory` and `rotationPathogenPressure`; strict refusal `ROTATION_REJECTED` with `enablingTool:'plant_field'` and advice.
- **Ledger/NAV settlement:** `managementQuality` multiplies biological yield → lot value; same factor does not post cash directly.
- **Exact source symbols:** `field-history.ts#rotationAcceptance`, `#rotationDiversityIndex`, `#plantingRotationQuality`, `#zonedRotationPenaltyFactor`, `#legumePredecessorQualityCredit`; `crop-quality.ts#refinedRotationQualityFactor`, `#ROTATION_INTERVAL_YEARS`; `agronomy.ts:2038-2046`.
