# Stage 3 — Invariant coverage

**Status: PARTIAL.** The hub is live and covers the standard set; bee-specific seams are
not validated. *Evidence: source-verified.*

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (106+) composes
cross-cutting rules and delegates (`assertLivestockState`, `assertAdvancedSystemsState`,
`assertExpansionState`, `assertDiversifiedState`, `assertManureManagementPlanState`,
...). Live callers: `facade.ts` run creation/restore and `runTick:102-104` on validated
Night close. No `assertBeesState` exists anywhere under `src/farmbench/engine` — grep
for the symbol returns nothing. Aquaculture pond checks are inline in
`invariants-extra.ts#assertExpansionState:194-228`. *source-verified.*

`lat.md/invariants.md#Invariant hub` promises per-domain validators that attribute a
failure to one subsystem. (committed-artifact)
**Fix:** extract bee checks into `assertBeesState` and call from the hub; extract pond
checks into `assertAquacultureState`.
