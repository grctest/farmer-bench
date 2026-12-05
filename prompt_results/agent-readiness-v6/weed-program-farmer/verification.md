# Verification — 41 weed program

Method: manual source trace only (read/glob/grep). No bash/tests/lint/typecheck/lat check/scripts/providers. Runtime not re-probed; future probe: operator-chosen seed, single ruleset, standard opening, 365 days.

## Trace verified
TOOL_REGISTRY (registry.ts:584) → providerVisibleTools/availableToolsForState (:771/:745) → validateToolArgs (tool-validation.ts:106) → invokeTool (dispatcher.ts:967) → handlers (field-work scout/set_tillage, scheduler start/activate, registry-work-orders create*) → engine (soil/agronomy/crop-operations/application-constraints) → Night (createAgronomySystem + settleAgronomyCharges) → observation (buildObservation, observe-alerts weed/resistance) → ledger (postLedgerEntry, weed tags) → scoring/invariants.

## Caller checks (grep, source-verified)
- advanceWeedSeedbank: agronomy.ts:1371 (Night), soil.ts:1299/1311 (projection), spatial/reserved-kernels.ts:160 (zone kernel, separate symbol).
- decayHerbicideCarryover: agronomy.ts:1383 only.
- projectWeedSeedbank: observe-alerts.ts:2121 (wired — L-41-3 resolved).
- weedCompletionCharges: agronomy.ts:2109 Night only. ledgerRecordsWeedCharge/weedChargeMemo: **no caller** in src/farmbench.
- weedToolForOrder: crop-operations.ts:1585, agronomy.ts:752, activation:865.
- tillagePolicySettlement: agronomy Night settledTillage; tillageSystemForbids via tillageConflictReason callers in completion/activation.
- checkApplicationLabel: work-order-label-checks + activation paths.

## Not verified
Runtime outcomes, 365-day completion, charge-in-normal-tick timing (exact-tick equality is source arithmetic, runtime ordering of scheduler vs agronomy within a tick not probed), profitability.

## Verdict restated
Partially functional; Technical: Partially supported; Economic: Not established.
