# Stage 3 — Gate checks (`spray_field` → checker → tool policy)

Evidence basis: seed not drawn (source-only audit; runtime not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Evidence matrix

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Public spray booking | `spray_field`; required alternatives `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc`/`rate`; optional `zones`/`zoneId`/`zoneIds`, `growthStageAtApplication`, `nozzleId`, `pressurePsi` (15–120), `boomHeightM` (0.3–1.5), `waterVolumeLPerAc` (20–400), `tankMixIds` (≤4), `expiredStockOverride`, `operatorId`, `machineId`/`implementId`, `strict`/`strictLabelMode`, ticket fields | order 15, `field_work`, phase M/A/E; `schemaWithExtraArgs('spray_field','field_work',ZONE_SCOPE_PROPERTIES)`; validator uses closed domain key set from `VALIDATION_ARG_KEYS` | `fieldWorkToolEntries` invoke → `createSprayWorkOrder` | gate chain, inventory reservation, work-order append | booking (agent) | work order + `WorkOrderEffectData {kind:'spray_field',...}` | warning codes, block arrays, enabling tools | inventory reserved, no cash yet | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (370–463); `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Public pre-gates | same | same | `closedWindowBlock`, `sprayDriftDecision(driftComplaintRisk(...))`, `sprayThresholdBlock`, `labelRateExceeded`, `duplicateSprayForField` | refusals before booking | booking | none | codes `PRECONDITION_FAILED`, `ENABLING_TOOL_REQUIRED`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `RESISTANCE_LIMIT` | none | `src/farmbench/tools/registry/field-work.ts` (385–460); `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Legal context | same handler arg set including `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`, `bufferMRequired`/`zoneBufferM`/`requiredBufferM`, `strict` | declared in `input-schema-fallbacks.json#tools.spray_field` | `sprayLegalContextWithBuffer` | produces `ZoneSprayLegalContext` | booking and activation | none | none | none | `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified |
| Pure checker | helper only | n/a | `checkApplicationLabel` first refusal; `applicationViolationReasons` full scan | none | both tool paths | none | `LABEL_VIOLATION` + reason | none | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#applicationViolationReasons` | source-verified |
| Tool policy | same | same | `checkStandardSprayBlocks` → `checkZoneSprayBlocks`; `applySprayLabelChecks` | blocks or records violations + warnings | booking and activation | `extendedSystems.compliance.violations` on booking | `blocks[]`, `warnings[]` | violation postings, no ledger entry for a warning | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkZoneSprayBlocks`, `#checkStandardSprayBlocks`, `#BLOCKING_LABEL_REASONS`, `#isBlockingLabelReason`, `#strictLabelPolicy` | source-verified |

## Trace and current findings

1. **Exposed — pass.** `spray_field` is the only spray creation entry; `createSprayWorkOrder` is a helper, not a shadow registration. Aliases are declared (`field_id`, `product_id`, `rate_l_ac`, `rateLPerAc`, `zone*`); schema admits every handler action used below (source-verified).
2. **Reachable — pass.** Product must exist in the catalog as `crop_protection` priced per `L`, rate must be finite/positive, inventory must cover `rate × acres` or the order queues with `enablingTool: order_input`; growth stage tag must match the stand; operator/sprayer credentials are checked at activation (source-verified).
3. **Executed — pass with defect.** Booking runs the real pure checker, then the tool policy. `applySprayLabelChecks` evaluates field-weather wind/temperature/inversion/rainfast, crop stage, neighbours, per-product annual applied rate, and records a `recordViolation` per non-blocking reason plus under-rate/streaky-coverage warnings (source-verified).
4. **First refusal vs public policy — pass.** The pure checker's first refusal is only used to append a missed reason to the full reason list (`work-order-label-checks.ts` lines 160–168); the public refusal comes from `checkStandardSprayBlocks`/`checkZoneSprayBlocks`. This is correctly separated (source-verified).
5. **Defect LAB-01 (High, still-open L-02) — caller legal values and buffer have no engine floor.** `sprayLegalContextWithBuffer` reads caller `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM` and uses them whenever no state stamp exists (lines 450–466, 516–535), and reads caller `bufferMRequired`/`zoneBufferM`/`requiredBufferM` into `legal.bufferM` (line 536). `checkZoneSprayBlocks` then **replaces** the label buffer with `legal.bufferM` (lines 429–431), so `bufferMRequired: 0` disables the `BUFFER` block. The prompt's "still open L-02" is confirmed at its current owners; no runtime probe was run (source-verified).
6. **Defect LAB-02 (High) — advertised default policy is unreachable.** `strictLabelPolicy` (lines 311–322) now reads `legal?.labelPolicy ?? runConfig.labelPolicy` — **the config-reading aspect of L-01 is resolved and is not re-reported** — but with nothing configured it returns `true`; `sprayLegalContextWithBuffer` never passes `labelPolicy`, and no public setter writes `runConfig.labelPolicy`. `strict: false` is ignored because the function's `true` is ORed with `legal.strict`. Meanwhile `sprayLabelPolicy()` publishes `mode:'standard'`, `labelGateInputs.strict: true` publishes the opposite, and the `spray_field` description promises standard pricing by default. Consequence: pollinator, max-rate, annual-rate, uncertified-RUP, wind, drift, rainfast and inversion cuts hard-block by default instead of booking with a priced violation, so the advertised priced path is dead (source-verified).
7. **Settled/durable — partial.** Booking only reserves inventory and records violations; cash and field mutations occur at scheduler completion (stage 6). No money is minted at booking (source-verified).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | exact schema, single registration, aliases admitted |
| Reachable | Pass | catalog/inventory/stage gates disclosed |
| Executed | Partial | real checker and policy run, but policy defaults diverge (LAB-01, LAB-02) |
| Effective | Partial | blocks and violations persist, but caller can lower the buffer |
| Observable and recoverable | Partial | strict/default contradiction not disclosed |
| Settled and durable | Pass for booking; see stage 6 for completion |
| Repeatable and economical | Not verified | no persona run |

No runtime success is claimed; all rows are **source-verified**.
