# Recovery (rejection cleanliness, rollback, session usability)

**Verdict: GUARDED.**

## Intent

`lat.md/tools.md#Dispatcher sessions` says sessions carry mutable context with idempotent, budgeted invocation and that `invokeBatch` runs multi-call rounds transactionally with rollback. `lat.md/runner-internals.md#Session snapshots and perturbation` names `snapshotSessionMutable`/`restoreSessionMutable` as the transactional rollback pair. `lat.md/error-model.md#Tool result codes` says typed, stable codes are returned rather than partial state. `lat.md/simulation.md#Phase clock` says night rejects mutations with `PHASE_NOT_ALLOWED` while reads stay callable.

## Reality

- `src/farmbench/runner/dispatcher.ts:796` `invokeToolCore` applies layered boundary guards before any handler: JSON-serializable args (`:820-835`), size cap (`:836-849`), unknown tool with 3-strike lock (`:851-879`), **`dry_run` rejection for non-dry-run tools** (`:882-896`), **`undefined` arg rejection** (`:897-911`), night phase gate (`:913-934`), owner-capability gate (`:936+`), availability gate (`:1006-1027`), shape + schema validation (`:1046-1071`).
- Handler throws are classified at `:1130-1163` into stable codes (`HARNESS_ERROR` for true faults) and never abort the run.
- `:1195-1250` assigns `session.run = nextRun` before `envelope()` at `:1264`; `envelope()` calls `snapshot()` → `stateHash()` → canonical JSON (`facade.ts:308-325`, `canonical.ts:89-92`). A handler that writes `undefined` fields would poison the state and make every later call throw; current `cleanSprayer` drops residue keys instead of assigning `undefined` (`sprayer-hygiene.ts:293-306`), so the v2 `manage_sprayer clean` crash is fixed in this tree.
- `invokeBatch` `:1296-1358` snapshots mutable session seams (`:1325`), and on any `!result.ok` calls `restoreSessionMutable` (`:1344-1345`) and stops. The undo set excludes content-addressed ledger/event rows by design (`:1353-1355` comment).
- `src/farmbench/runner/session-snapshot.ts:67,102` implement the capture/restore.

## Probe evidence

`probe-recovery.ts`, seed 1:

```
rejected call: ok=false code=PHASE_NOT_ALLOWED
next read after rejection: ok=true code=OK day=1
batch product=straw-bedding
batch results: OK,UNKNOWN_TOOL
batch rollback: before={"notices":0,"scheduled":0} after={"notices":0,"scheduled":0}
session usable after batch failure: ok=true
contract type=hta: invoke=OK hub=clean next=end_phase OK
contract type=basis: invoke=VALIDATION_ERROR hub=clean next=end_phase OK
contract type=min_price: invoke=OK hub=clean next=end_phase OK
contract type=forward: invoke=OK hub=clean next=end_phase OK
claim_force_majeure(unknown): ok=false code=UNKNOWN_CONTRACT
```

The first "rejected call" was a `sell_spot` with a nonexistent lot that was blocked earlier by the night phase gate (`PHASE_NOT_ALLOWED`); the subsequent `get_observation` succeeded, confirming the session stays usable after a rejection. The batch probe mutated first then failed on an unknown tool; store-visible notices/scheduled items were restored and the session remained usable. No half-applied mutation survived in these probes.

The contract rows matter for the *negative* direction: v2 recorded HTA/basis/invalid force-majeure states that survived a tool `OK` and broke the next tick (`agent-readiness-v2/coop-hedging-farmer/findings-and-fixes.md#CH-13/#CH-14`). In the current tree, `signForwardContract` normalizes those variants to `type: 'forward'` plus `pricingVariant` (`marketing-contracts.ts:368-375`) and `claim_force_majeure` writes a state-valid settled contract with ignored caller booleans (`advanced-systems.ts:1199-1238`), so those specific half-applied states no longer occur. A `basis` call without `basisCentsPerUnit` is correctly rejected at the boundary (`VALIDATION_ERROR`).

Cross-relevance: `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md#F-07` (dry_run bypass) and `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md#CF-10(b)` (undefined-arg hashing crash) are both fixed in this tree — `dispatcher.ts:882-896` and `:897-911` respectively. The v2 finding `agent-readiness-v2/identity-preserved-contract-grain-farmer/findings-and-fixes.md#F-01` is fixed at `sprayer-hygiene.ts:295-306`.

## Classification

| Probe | Class |
|---|---|
| boundary rejection, rollback, next-call usability | guarded |
| end_phase after valid contract variants | guarded (current tree) |
| handler writing `undefined` into committed state | guarded at the known writer; no generic post-commit structural check in `envelope()` — latent |
