# Step 3 — Extract helpers

Proposals only — no source was edited. Each helper is module-private, named, and gets an explicit parameter/return contract; no exception is added to the gate.

## F-01 — `engine/crop-completion.ts#applyHarvestCompletion` (1193)

```
function validateHarvestCompletion(state, order, effectData, field, crop): void  // throws TypeError
function deriveHarvestOutcome(state, field, crop, effectData, clock, grainHandling, seed, rockTrapEngaged): HarvestOutcome
function applyHarvestFieldChanges(state, fieldIndex, outcome): FarmState   // spreads, compaction, soil
function postHarvestLedger(ledger, outcome): LedgerState                    // three postings in order
export function applyHarvestCompletion(...) {
  validateHarvestCompletion(...);
  const outcome = deriveHarvestOutcome(...);
  const next = applyHarvestFieldChanges(...);
  return { ...next, ledger: postHarvestLedger(next.ledger, outcome) };
}
```
Keep the `uniform` call inside `deriveHarvestOutcome` at its current point in the fold; do not hoist or precompute it. Preserve conditional spreads at :1745/:2318 and notice/lot key order.

## F-02 — `tools/registry/machinery.ts` anonymous `hire_contractor` (1039)

```
function resolveContractorService(input): { service; fieldId } | reject
function quoteContractorCapacity(state, service, catalog?): CapacityQuote | reject
function applyContractorFieldEffect(state, quote, args): ToolInvocationResult
// invoke: resolve → quote → per-service effect, preserving the no-service refusal first
```
Keep the existing description string and result-code shape; `TOOL_REGISTRY` parity tests must stay green.

## F-03 — `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (1022)

```
function preflightActivation(state, input, catalog): {kind:'reject'; result} | {kind:'continue'; order; machine; operator}
function commitActivation(state, plan): ToolInvocationResult
```
The ten early-return codes at :158-264 keep their exact order and payloads. Keep the `@lat:` at :127 (`tool-plumbing#Work-order variants`) on the exported function.

## F-04 — `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (950)

```
const SALE_ACTION_SETTlers = { ... }  // mirrors outside switches at :76-105/:980-997/:997-1026
function settleLivestockSale(state, action, input): ToolInvocationResult
```
Do not reorder buyer standing → grade haircut → lot movement.

## F-05 — system factories (agronomy 885/877, livestock-tick 878/828, bees 859/846)

Keep each `create*System` returning the same object shape; extract `advanceOneField`, `advanceOneHerd`, `advanceOneColony` from the inner `run` bodies and call them from the unchanged loop. Do not change loop iteration order or the context object keys.

## F-06 — planting (846) and collectLivestock (807)

Mirror F-03 (`validate`/`plan`/`commit`) for planting, preserving the flagged-leak invariant; split `collectLivestock` by livestock group with one shared accumulator.

## Naming / comments

Every extracted helper gets a name that states its effect (`derive…`, `post…`, `preflight…`) and a Purpose/Owner/Sync comment per `CONTRIBUTING.md:39-42`. Put rationale in leading JSDoc, not in-body comments, because the gate counts in-body comment lines toward the function's length.
