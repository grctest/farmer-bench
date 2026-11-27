# Stage 1 — Identity and state — `herbicide-carryover`

`herbicideCarryover` is an optional 0..1 `FieldState` number written from a labelled spray's applied rate. There is no catalog residue profile; the value is engine-derived at spray completion and published raw by `get_field_status`.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `FieldState.herbicideCarryover?: number` declared 0..1 | source-verified | PASS | src/farmbench/engine/state/field-state.ts:104-105 |
| Value written from applied-rate/label ratio plus under-dose | source-verified | PASS | src/farmbench/engine/crop-operations.ts:798-807 |
| `get_field_status` publishes raw `herbicideCarryover` | source-verified | PASS | src/farmbench/tools/registry/observability.ts:670 |
| No residue profile in catalogs; `0` literal repeated | source-verified | FINDING (Medium) | grep: agronomy.ts:887, crop-operations.ts:803, crop-completion.ts:725, yield.ts:347 |
| No field-level invariant bounds the value | source-verified | FINDING (Medium) | src/farmbench/engine/state/invariants.ts:98, :452-460 |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (field_work, `*`, read-only) accepts `fieldId`/`field_id` (`input-schema-fallbacks.json#tools.get_field_status`). `spray_field` (M/A/E) is the only writer path, requiring `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc` alternatives (registry.ts#REQUIRED_TOOL_ARGS:281-285).
- **Registration and availability predicate.** Both single-registered and provider-visible (registry.ts#TOOL_BY_NAME:453-462, #providerVisibleTools:541-543); `availableToolsForState` (:519-538) applies only phase/domain gates.
- **Handler.** `spray_field` handler (field-work.ts:134-150) → `createSprayWorkOrder` (registry-work-orders.ts:1337) → completion in `crop-operations.ts:735-841` stamps the residue.
- **Engine mutation.** `herbicideCarryover = min(1, prior + (appliedRate/label.maxRate)×0.25 + underDose×0.1)`.
- **Scheduler/Night caller.** Night agronomy decays it (stage 2); scheduler completes the spray order.
- **Persisted state and invariants.** `field.herbicideCarryover` survives snapshots; `assertStateInvariants` (invariants.ts:98) has no bound for it.
- **Observation/alert.** Raw status readout at observability.ts:670; no observation or scout field carries it.
- **Ledger/NAV settlement.** Residue posts no cash itself; it changes planting fitness and yield (stage 8).
- **Exact source symbols.** field-state.ts:104-105; crop-operations.ts:798-807; observability.ts:317, :670; invariants.ts:98, :452-460.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS (status only). Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — identity and write path are real; no catalog profile, no invariant and no observation surface beyond the raw status field.
