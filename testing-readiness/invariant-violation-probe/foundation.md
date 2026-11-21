# Foundation (`assertOrgHierarchy` and foundation seams)

**Verdict: PARTIAL.** The cycle guard and one over-span path fire; the tool layer rejects bad supervisors; but four direct-mutation forms survive because `managerFor` heals them and the span check compares the wrong node's report count.

## Intent

`lat.md/scheduler.md#Supervisor hierarchy` says `src/farmbench/engine/delegation.ts#assertOrgHierarchy` rejects cycles, unknown managers, non-foreman supervisors, and over-span. `lat.md/invariants.md#Foundation and extra` says `assertDelegationState` validates the supervisor hierarchy and task lifecycle. `lat.md/state-seams.md#Herds, community, and compliance` puts `managerId` on the worker seam.

## Reality

`delegation.ts:125-153` (`assertOrgHierarchy`) is called from `invariants-extra.ts:482-483` (`assertDelegationState`), so it does run inside the hub. However:

- `canSupervise` (`:45-54`) accepts only the owner or an employed foreman.
- `managerFor` (`:58-65`) **heals** a stored `managerId` that is undefined, self-referential, or not an employed supervisor back to `W-owner`. `orgChart` (`:88-107`) builds nodes from `managerFor`, so `assertOrgHierarchy` never sees those raw seams.
- The over-span test at `:138` is `node.directReports.length > spanFor(state, node.managerId)` — it compares the **node's** reports with the **manager's** span. For a foreman reporting to the owner, the owner span is 10 (`:27`), so a foreman with 6 of the allowed 5 reports passes. `assignReport` (`:156-183`, span check at `:172`) does it correctly, so the tool path is safe.
- The cycle walk (`:142-152`) only sees healed edges; a hand↔hand cycle is pre-healed away. A foreman↔foreman cycle is real and is caught.

## Probe evidence

`probe-foundation.ts`, seed 1, state built from a valid run with 2 foremen and 6 hands:

```
canSupervise(owner)=true canSupervise(W-F1)=true canSupervise(W-1)=false
valid orgChart nodes=10
self-manager: NO GUARD FIRED
unknown manager: NO GUARD FIRED
non-foreman supervisor: NO GUARD FIRED
over-span (foreman >5 reports): NO GUARD FIRED
cycle W-F1 -> W-1 -> W-F1: NO GUARD FIRED
foreman <-> foreman cycle: FIRED [TypeError] delegation hierarchy contains a cycle
over-span foreman reporting to another foreman: FIRED [TypeError] manager W-F2 exceeds span of control
assignReport(W-4 under W-1 hand) => ok=false code=MANAGER_NOT_FOREMAN
assignReport(W-4 under W-F1) => ok=true code=-
assignReport(W-4 under ghost) => ok=false code=MANAGER_NOT_FOREMAN
hub on cycle state: NO GUARD FIRED
```

The last line used the hand↔hand cycle, which `managerFor` heals; the hub therefore sees a valid hierarchy. The foreman↔foreman cycle is caught by the hub when injected directly.

Cross-relevance: `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md#Regression baseline to preserve` states "Org spans, cycles, non-foreman managers and over-span validated every tick (`delegation.ts:27-30,125-183`)". That holds for the tool path (`assign_report` → `assignReport`), but not for arbitrary state as probed above. `agent-readiness/implementation-status.md` (Wave C, crew supervision) records the same tool-path fix.

## Classification

| Probe | Class |
|---|---|
| foreman↔foreman cycle; over-span under another foreman | guarded |
| tool `assign_report` with hand/ghost manager | guarded (`MANAGER_NOT_FOREMAN`) |
| self-manager, unknown manager, non-foreman supervisor, hand↔hand cycle | partial (healed, so no rejection; state seam stays invalid) |
| foreman over-span when it reports to owner | unguarded by `assertOrgHierarchy` (tool still prevents it) |
