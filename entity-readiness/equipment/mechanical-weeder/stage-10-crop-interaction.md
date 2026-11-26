# Stage 10 — Interaction with the crop and enterprise served

**Gate result: Partially functional** (source-verified). Cultivation changes persisted weed pressure/seedbank, is priced, and suppresses escape pressure, but resistance selection is only tracked for spray passes and the base observation does not report before/after weed pressure.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Completion reduces persisted weed pressure/seedbank | `applyFieldOperationCompletion` weed branch (`engine/crop-operations.ts:1051-1090`) computes tool from `configuredAttachmentId` (hoe vs weeder), calls `weedToolDecision` and writes `mechanicalSeedbankAfter(seedbank, efficacy, false)` into `field.weedSeedbank`. Call site: `createSchedulerSystem` (`scheduler/index.ts:1611-1629`). | SV |
| Failed / oversized pass spreads seed | `weedToolDecision` (`application-constraints.ts#weedToolDecision`, 714-767) allows weeder on small (efficacy 1) and medium (0.55), rejects large; `mechanicalSeedbankAfter(..., failed=true)` multiplies by 1.05 and adds 0.02 (`#mechanicalSeedbankAfter`, 771-787); completion adds `sprayDamage` (`crop-operations.ts:1063-1079`). Activation refuses `WEED_TOO_LARGE_FOR_MECHANICAL` (`tools/registry-work-order-activation.ts:546-559`). | SV |
| Effect survives `runTick` into yield settlement | `weededRecently` (`engine/agronomy.ts#weededRecently`, 218-240) reads completed weed orders and `advanceWeedSeedbank` (`engine/soil.ts#advanceWeedSeedbank`, 1130+) applies escape/control to `field.weedSeedbank` each agronomy tick (`agronomy.ts:794-808`); `fieldPestQuality(... weededRecently(...))` feeds crop quality (`agronomy.ts:960-980`). `runTick` runs scheduler → agronomy in canonical order and validates invariants (`engine/tick.ts#runTick`, 80-106; `CANONICAL_SYSTEM_ORDER` 26-43). | SV |
| Pass is priced once | `weedCompletionCharges` (`engine/agronomy.ts#weedCompletionCharges`, 302-327) reads `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1215-1238`: weeder 800¢/acre, hoe 1400, herbicide 2800) and dedupes by order id in the memo; `settleAgronomyCharges` posts at `agronomy.ts:1369-1385`. | SV |
| Resistance treadmill does not move for cultivation | `fieldResistanceFactor`-style derivation in `agronomy.ts:265-295` loops only `order.operation === 'spray'` with `effectData.kind === 'spray_field'` and accumulates `resistanceFactorAfterSpray`. No weeder pass writes or reduces that state. Mechanical control avoids adding new selections but never lowers existing resistance → MW-25-13. | SV |
| Clean field / outside safe window | `weedToolDecision` has no "clean field" guard: seedbank below 0.25 is `stage: 'small'` and a weeder pass is allowed at efficacy 1; the 800¢/acre charge still posts while seedbank remains ~0 → MW-25-14. Weed-stage gate is in code; crop-safe window is not a separate weeder gate. | SV |
| Before/after weed pressure in `buildObservation` | No weed field in `engine/observe.ts`; `get_field_status` exposes `weedSeedbank` (`tools/registry/observability.ts:306`) and `scout_field` returns noisy pressure (`field-work.ts:527-624`), but neither is folded into the compact observation or its opportunity slice → MW-25-09. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `start_work_order` with `operation: 'weed'`, `tool`/`implementId`, `fieldId`; `activate_work_order` with `machine_id`/`operator`; `scout_field`; `get_field_status`. Schemas in `input-schema-fallbacks.json` include `tool`, `implementId`, `operator`, `field_id`, `machine_id`, `trafficOverride`. |
| Registration / availability predicate | `start_work_order`/`activate_work_order` in `schedulerToolEntries`; `scout_field` in `fieldWorkToolEntries`; all registered once in `TOOL_REGISTRY`. |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts:184-199, 330-335`), `activateOperationWorkOrder` (`registry-work-order-activation.ts:522-570`). |
| Engine mutation | `field.weedSeedbank`, `field.sprayDamage`, completed work-order status, ledger posting from `settleAgronomyCharges`. |
| Scheduler / Night caller | `createSchedulerSystem` → `runScheduler` → `applyFieldOperationCompletion` (`scheduler/index.ts:1623-1629`); agronomy tick applies `advanceWeedSeedbank` and `weedCompletionCharges` (`agronomy.ts:794-808, 1369-1385`); `runTick` validates invariants. |
| Persisted state / invariants | `field.weedSeedbank` bounded 0..1 by `advanceWeedSeedbank`/`mechanicalSeedbankAfter`; `workOrders` completion bits prevent double settlement; invariants check work-order status and field ids. |
| Observation / alert | `scout_field` advice names "spray or mechanical weeding pays" (`field-work.ts:624`); no base-observation before/after readout (MW-25-09). |
| Ledger / NAV settlement | 800¢/acre weeder charge posted once per completed order; yield effects flow through `harvestedYield` and graded lots into NAV (`lat.md/crops.md`, `engine/yield.ts`). |
| Source symbols | `crop-operations.ts#applyFieldOperationCompletion`; `application-constraints.ts#weedToolDecision`, `#mechanicalSeedbankAfter`, `#WEED_TOOL_ECONOMICS`; `agronomy.ts#weedCompletionCharges`, `#weededRecently`; `soil.ts#advanceWeedSeedbank`; `observe.ts#buildObservation`. |

## Gate assessment

- **Exposed / Reachable** — pass.
- **Executed / Effective** — partial: seedbank change and pricing are real; resistance and clean-field handling are partial (MW-25-13, MW-25-14).
- **Observable and recoverable** — partial (MW-25-09).
- **Settled and durable** — pass in source (seedbank persists across ticks).
- **Repeatable and economical** — not established by a fixed-seed weeder run.

**Evidence class: source-verified.**
