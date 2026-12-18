# Stage 9 — Rotation memory and repeat seasons

**Verdict: Fully functional** (source-verified). No finding; runtime persistence across a real second season not re-probed.

## Gates

| Gate | Result |
|---|---|
| Exposed | `get_field_status`/`get_observation` publish rotation advisory, zone history via raw zone arrays; `legumeNCreditForCrop` consumed at termination. |
| Reachable | History bounds enforced structurally; zone series keyed `fieldId:zoneId`. |
| Executed | `appendZoneHistory` on every zone cut; `appendZonedHistory`/`mergeZonedHistoryToField` carry zone rows into field history. |
| Effective | Per-zone rotation penalty and legume N credit apply to next crop/year; flower pathologies share sclerotinia host group. |
| Observable/recoverable | Rotation advisory reports basis and empty-history marker; no enabling tool needed (advisory). |
| Settled/durable | Zone histories persist on `zone.priorCropHistory`; field histories bounded to four seasons; cut-cycle rollover pin. |
| Repeatable | Second season zones retain soil/quality/cut state via persisted stand and `flowerCutCycleForYear` reset. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Zone history append on cut | `crop-zones.ts#appendZoneHistory` (1489–1507) keyed by fieldId+zoneId | source-verified |
| Zoned history writers | `field-zones.ts#appendZonedHistory` (414), `#mergeZonedHistoryToField` (433) | source-verified |
| Rotation penalty | `crop-zones.ts#rotationPenaltyForZone` (1509), `field-history.ts#rotationPenaltyForZoneHistory` (475), `#rotationPenaltyForZonedStore` (497) | source-verified |
| Legume N credit | `crop-zones.ts#legumeNCreditForCrop`, consumed `crop-zone-commit.ts:644` | source-verified |
| Zone stand telemetry across cuts | `crop-zones.ts#withStandTelemetry` (1803–1814), `CropStandTelemetry` (1783–1800) | source-verified |
| Flower cut rollover pin | `crop-zones.ts#assertFlowerCutRolloverReplay` (1137–1180), `flowerCutCycleForYear` | source-verified |
| Four-season bounds | `field-history.ts` series bounded to most recent four seasons; `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_field_status` rotation advisory; no tool directly mutates zone history.
- **Registration/availability:** observe group reads; engine-side history writers run on cut/completion.
- **Handler:** `harvestZone` appends a zone history row per cut (`zoneHistoryContributions`); `applyZoneDECommit` mirrors to field history.
- **Engine mutation:** `priorCropHistory` grows on zones; termination books legume N once per crop-year; `createFieldZones` seeds zone store from existing histories (`field-history.ts#withFieldZoneHistories`).
- **Scheduler/Night:** Night quality/stand passes use persisted zone stands; no separate rotation settlement.
- **Persisted state/invariants:** zone `priorCropHistory`, field history four-season bound, cut-cycle `cycleStartYearIndex/Day`.
- **Observation/alert:** rotation advisory and per-zone history in raw reads.
- **Ledger/NAV:** rotation penalties feed yield/quality factors that price zoned growing crops and lots.
- **Exact source symbols:** `crop-zones.ts#appendZoneHistory/#rotationPenaltyForZone/#withStandTelemetry/#assertFlowerCutRolloverReplay`, `field-zones.ts#appendZonedHistory/#mergeZonedHistoryToField`, `field-history.ts#rotationPenaltyForZoneHistory`.
- **Evidence class:** source-verified; the day-365→730 persistence is pinned in code but not runtime-probed.
