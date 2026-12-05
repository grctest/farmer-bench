# 84 / Stage 6 — Consequences

Completion path: scheduler → `applySprayWorkOrder`
(`engine/crop-operations.ts:1249`, core `:791-…`, field stamp `:1045-1125`) →
drift complaints (`engine/crop-interventions.ts:322-416`) or stop-breach
pricing (`crop-operations.ts:1135-1210`). Zone completion stamps per-zone
PHI/annual state (`engine/crop-zone-commit.ts:665`, grep-verified).

## Evidence matrix

| Consequence | Trace | Evidence | Verdict |
|---|---|---|---|
| REI closure | `reiUntilTickFromHours(ticks,12)` + `field.rei{untilTick,untilDay,untilYearIndex}` (`crop-operations.ts:1035-1063`); entry blocked at activation `SAFETY_BLOCK` unless supervisor override (`registry-work-order-activation.ts:762-789`) | source-verified | Pass |
| Supervisor override | `reiOverrideConsequence` (`engine/application-constraints.ts:1422-1436`): fatigue +15, morale −10, 2-day minor injury, `spray_label` violation, `REI_OVERRIDE_ILLNESS` notice; applied to operator worker record + field stamp (`activation:790-858`). Live callers of `reiEntryBlocked`/`reiOverrideConsequence` confirmed in activation | source-verified | Pass |
| REI helpers audit | `REI_OVERRIDE_MODES` (`engine/state/foundation-seams.ts`, symbol cited in prompt; consumed by label read tool `reiModes`), `reiUntilTickFromHours:1390` (caller completion), `crop-interventions.ts#reiEntryOutcome` — not separately traced (activation gate above is the live path) | partial | Pass for traced path |
| Drift complaints/standing | `applySprayDriftComplaints`: seeded roll per neighbour, dedup notice `NOTICE-SPRAY-DRIFT-<order>-<neighbour>`, `recordDriftComplaint` (via `engine/community.ts#driftComplaintRisk:734`, `recordNeighbourComplaint:616` family) with magnitude; gated passes (strict-blocked) never reach completion, so no complaint — gated vs ungated differ in state+cash | source-verified | Pass |
| Efficacy loss | `sprayCoverageEfficacy` (`crop-interventions.ts:215-231`) folds stock/setup/drift/scouting/sub-label factors; under-dosed passes also raise weed seedbank (`crop-operations.ts:1107-1124`) | source-verified | Pass |
| Resistance | `resistanceFactorAfterSpray` (`application-constraints.ts:1805`) live callers: `engine/agronomy.ts:678`, `engine/pests.ts:1218`, `engine/spatial-nutrients-spray-health.ts:861` (grep-verified); booking gate `sprayResistanceDecision ≥0.9` blocks (`field-work-resistance.ts:22-33,214-226`); mode stamping `withRecordedSprayMode:36-69` | source-verified | Pass |
| Inventory/ledger | Completed spray consumes L lots and posts crop-protection cost in completion (inventory checked at creation `:1908-1930` — insufficient ⇒ `QUEUED` with `enablingTool:'order_input'`, no chemical consumed) | source-verified | Pass |
| PHI harvest handling | Harvest completion scans completed sprays: inside `phiDays` ⇒ sample-grade downgrade + label violation ("free will, priced") (`engine/crop-completion-harvest.ts:631-655`) | source-verified | Pass (priced, not blocked) |
| Plant-back stamps | `plantBackAppliedDay/Year/RequiredDays` stamped when `plantBackDays>0` (`crop-operations.ts:1064-1081`) — feeds Stage 4 derivation | source-verified | Pass |
| Violation records | `recordViolation` (`engine/compliance.ts:833`, symbol-verified) called per mapped reason at booking (`work-order-label-checks.ts:203,209-212`); downstream Night inspection cash consequence not traced in this audit | partial | Pass (recording) |

## Gated vs ungated difference

Strict/base-blocked bookings return `LABEL_VIOLATION` with original state
(no inventory, no violation record, no REI stamp). Booked-but-cutting
passes (TEMPERATURE/STAGE_WINDOW/under-rate, plus any cut when a caller
forges legal inputs per F1) consume inventory, stamp REI/plant-back/annual
rates, and accrue violations/drift/resistance. The difference is real and
persisted — **provided the gate inputs are honest** (F1/F2 caveats).

## Stage verdict: Functional (source-level)

All named consequences have live callers and persisted stamps. Runtime not
probed; Night inspection cash from violation records was not traced.
