# Stage 4 — Effective

**Verdict: Partial.** Seed `farmbench-audit-sprayhand-01`, `standard`, 365-day horizon. Evidence: source-verified.

## Evidence matrix

| Intended effect | Source symbol | Evidence / verdict |
|---|---|---|
| Certified spray hand binds and applies chemistry; efficacy changes crop quality | `crop-operations.ts#applySprayWorkOrder` lines 1016–1087 (`sprayerCoverageFactor`, `scoutingEfficacyFactor`, `driftDepositionFactor`, `sprayCoverageEfficacy`) | source-verified, works |
| Skill changes application quality / drift risk | `workforce.ts#workerSkillFactor` (1190–1209) callers: `crop-completion-harvest.ts:1379`, `registry/livestock.ts:1747`, `registry/labor.ts:1251` — **no spray settlement caller** | source-verified, **gap SPRAY-02** |
| Buffer hard block derives from label/state | `work-order-planning.ts#sprayLegalContextWithBuffer` line 536 passes caller `bufferMRequired/zoneBufferM/requiredBufferM`; `work-order-label-checks.ts#checkZoneSprayBlocks` lines 429–432 overwrite `productLabel.bufferM` with that caller value | source-verified, **gap SPRAY-01** |
| Sensitive distance derives from neighbour/field state | `work-order-planning.ts` lines 508–535 derive from `nearestSensitiveNeighbour`/`field.distanceToWaterM`, caller used only when neither exists | source-verified, works (except caller buffer override above) |
| Application rate/over-application changes crop damage, resistance and cost | `crop-operations.ts#applySprayWorkOrder` (`subLabelRateOutcome`, `overRate`), `machinery-system.ts` over-application waste posting (1286–1289), `agronomy-spray-efficacy.ts#sprayEfficacyForField` (haircut capped 0.5) | source-verified, works |
| Drift complaint lowers neighbour standing and priced terms | `crop-interventions.ts#applySprayDriftComplaints` (344–438) → `community.ts#recordDriftComplaint`/`recordDriftComplaintAtMagnitude` → `recordNeighbourComplaint` → `adjustNeighbourStanding` (550) | source-verified, works |
| PHI/REI/plant-back consumed at execution, not advisory | `application-constraints.ts#checkApplicationLabel`/`#applicationViolationReasons` (519, 1481), `reiEntryOutcome` (crop-interventions.ts:440+), `field.rei`/`plantBack*` stamps in `crop-operations.ts` (1103–1160) | source-verified, works |
| Spray standing duty consumes capacity and posts pay | `workforce.ts#advanceSprayStandingDuties` (596–691) only updates roundCount/reliability/morale; `dutyHoursForWorkerOnDay` (948–974) reads only `standingDuties`, never `sprayStandingDuties` | source-verified, **gap SPRAY-07b** |
| Every sale outlet reads one persisted truth | `community.ts#sprayDriftDecision` delegates to `application-constraints.ts#sprayDriftDecision` (1037–1052) with one tolerance 0.25; `sprayDecisionWeather` shared across label tool and settlement | source-verified, works |

## Complete trace

- Public tool/action + schema: `spray_field`, `manage_workforce action=spray_duty`, `manage_sprayer`, `activate_work_order`.
- Handler: `registry-work-orders.ts#createSprayWorkOrder`; `work-order-label-checks.ts#checkZoneSprayBlocks`, `#checkStandardSprayBlocks`, `#applySprayLabelChecks`.
- Engine mutation: efficacy factor (`crop-operations.ts:1081`), crop quality (`crop-completion.ts`/`agronomy.ts:1645`), standing (`community.ts`), residue (`sprayer-hygiene.ts`), plant-back/REI stamps (`crop-operations.ts:1103–1160`).
- Scheduler/Night: `scheduler/index.ts#runScheduler`; `labor-system.ts` Night duty/pay pass; `machinery-system.ts` Night over-application waste.
- Observation: `observe-views.ts#fieldDecisionProjection` publishes the same drift decision (`sprayDriftDecision` at 3721) and spray verdict; `get_crop_protection_label` read tool.
- Ledger/NAV: `crop_protection`/`cash` postings at `crop-operations.ts:955, 1284`, `machinery-system.ts:1289`, `agronomy-charges.ts:96`; neighbour standing reaches buyer terms via `communityStandingMultiplier`.

## Open findings

- **SPRAY-01 (High):** caller-supplied buffer value can disable the BUFFER hard block. See findings-and-fixes.md.
- **SPRAY-02 (Medium):** skill has no spray efficacy/drift coupling.
- **SPRAY-07b (Medium):** spray standing-duty hours are not booked or paid.
