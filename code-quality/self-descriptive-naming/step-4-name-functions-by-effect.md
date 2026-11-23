# Step 4 — Name functions by effect

Spec §3.4: a function name should state what it returns or mutates, not how it does it. The section-4 anchors are the model: `scoreFarmRun` returns a score breakdown, `assertStateInvariants` enforces state validity, `buildObservation` projects state into an observation, `navSnapshot` returns a cached NAV, `isSuccessfulEnvelope`/`isFailedEnvelope` narrow a union.

## F-04 — `result()` builds an `ExploitResult` (Medium)

`src/farmbench/validity/exploits.ts:330-346`:

```ts
/** Result. */
function result(
  botId: ExploitBotId,
  profitCents: number,
  detail: string,
  riskCarrying = false,
): ExploitResult {
  const allowed = riskCarrying
    ? RISK_CARRYING_MARGIN_CENTS
    : MARGIN_RULE_MAX_PROFIT_CENTS;
  return { botId, profitCents, marginHeld: profitCents <= allowed, detail };
}
```

The name states neither the returned type nor the mutation (there is none) and collides conceptually with the many `const result` locals elsewhere. The comment "Result." merely restates the name — `CONTRIBUTING.md` says to **enrich** such comments with Purpose / Owner / Sync rather than delete them. Proposed fix:

- rename `result` → `buildExploitResult`;
- rename `riskCarrying` → `carriesRisk` (see step 3);
- enrich the comment, e.g. "Builds an `ExploitResult` and applies the zero-profit margin rule. Purpose: one canonical pass/fail record per probe. Owner: validity/exploits.ts. Sync: the margin constants must stay in step with `MARGIN_RULE_MAX_PROFIT_CENTS` / `RISK_CARRYING_MARGIN_CENTS`.";
- update all 17 call sites at `exploits.ts:436,437,444,451,457,462,467,475,483,488,493,498,505,510,515,521` (plus the declaration at `:331`).

## F-08 — `handleParasiteActions` is a conditional mutation dispatcher (Medium)

`src/farmbench/tools/livestock/registry-livestock-parasites.ts:21-34`:

```ts
/**
 * Handles FEC/drench/footbath/fly-control/housing-check/programme-status.
 * Returns null when the action is not a parasite action (pure move, POST).
 */
export function handleParasiteActions(
  state, input, action, herd, herdId, index, context?,
): ToolInvocationResult | null
```

"Handle" describes the mechanism (a switch over `action`), while the contract is "try to apply a parasite action; return `null` when this tool call is not one". Proposed: `tryApplyParasiteAction` (or `applyParasiteActionIfRequested`). Call sites: import and invocation at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:61,81`. Keep the `// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]` backlink at `registry-livestock-parasites.ts:21` on the same function.

## Names checked and already effect-named

- `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts`) — states outcome and uncertainty; `result` locals around it are fine.
- `processValueAddedBatch` (`engine/value-added-processing.ts:343`) and `processHarvestLot` (`engine/postharvest.ts:177`) — "process" is the domain verb for a batch/lot transformation and the object is named.
- `assertLedgerBalanced`, `assertNavBreakdownReconciles`, `assertStateInvariants` — assertion effects are explicit.
- `writeOpeningImpl`, `readSnapshotImpl`, `commitPhaseImpl` etc. in `persistence/{run-store,snapshot-storage}.ts` use `Impl` to mark private transaction bodies. This is a "how" suffix, but each is paired one-to-one with the public effect-named entry point and is a private module detail; renaming them would be churn without reader benefit. Not proposed.

## Rule to carry forward

`build*`/`compute*` for pure returns, `assert*`/`validate*` for guards, `apply*`/`commit*` for mutations, `try*`/`maybe*` for conditional or no-op paths. Avoid bare `handle*`, `result`, and `do*`.
