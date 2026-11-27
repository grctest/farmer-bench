# Step 4 — Name functions by effect

A function name should state what it returns or mutates, not merely its mechanism.

## N-06 — `handleParasiteActions` (Medium, open)

```ts
// tools/livestock/registry-livestock-parasites.ts (declaration near :26)
/**
 * Handles FEC/drench/footbath/fly-control/housing-check/programme-status.
 * Returns null when the action is not a parasite action (pure move, POST).
 */
export function handleParasiteActions(...): ToolInvocationResult | null
```

Callers: `tools/livestock/registry-livestock-husbandry.ts:63` (import) and `:83` (call). `lat.md/tool-plumbing.md:11` contains a wiki link `[[src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions]]`, and the file carries `// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]` above the function.

Effect: the surprising part of this function is the nullable "not my action" branch; `handle...` hides it. Proposed text-only rename: `handleParasiteActions` → `tryApplyParasiteAction`, updating the declaration, both call sites, and the `lat.md` wiki link while leaving the `@lat:` backlink on the renamed function.

## N-07 — `envelope()` constructor in the dispatcher (Medium, new)

```ts
// runner/dispatcher.ts:584
function envelope<TData>(
  session: ToolSession, ok: boolean, code: string, data: TData,
): ToolEnvelope<TData> { ... }
```

`envelope` is a noun used as a factory. Sibling constructors in the same file are `rejectedToolEnvelope` (`:629`) and `envelopeAfterBudgetClosure` (`:704`), which name their product and effect. Call sites: `:638,709,896,1182,1283,1342,1525`. Proposed: `envelope` → `buildToolEnvelope` at all eight sites, and rename `result` params/locals that hold a `ToolEnvelope` (`:197,706,896,1525`) → `toolEnvelope`. Private function; no barrel or manifest change.

## Section-4 anchors — verified effect-named (no action)

- `engine/scoring.ts:718` `scoreFarmRun` returns `FarmScoreBreakdown` with `openingBases`/`terminalBases`, `profitCents`, `profitable`, `outcome` — says what it produces and carries both valuation bases.
- `engine/state/invariants.ts:89` `assertStateInvariants` asserts a fixed ordered set; `engine/facade.ts:318` `navSnapshot` returns `{ navCents, navBasis }` and shares the identity cache.
- `engine/observe.ts:1179` `buildObservation` (with an enriched Purpose/Owner/Sync comment) states its product; `runner/dispatcher.ts:341,348` `isSuccessfulEnvelope`/`isFailedEnvelope` are predicate-named type guards, exported in `api-manifest.json:582,593`.
- `core/money.ts:14` `Money` and the `core/units.ts` conversion helpers are unit-bearing.

No rename proposed for any of these; they are the target style for N-06/N-07.
