# Stage 1 - Identity, role string, and how the agent inhabits the owner

Verdict: **Partial** (identity exists and is guarded; the owner is not a persisted entity and one id path admits lookalikes).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| The owner id is `W-owner` and the role node is `owner` | source-verified | `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` (line 30), `#orgChart` (108-127: `role: 'owner'`, `managerId: ORG_OWNER_ID`) | Holds: the owner node is always the first node and is its own manager (root). |
| `ORG_OWNER_ID` is the stable root of `orgChart` | source-verified | `delegation.ts#orgChart`, `#managerFor` (78-85: owner maps to owner) | Holds. `delegationView` always lists the owner among supervisors (`role === 'owner'`). |
| The opening state contains the owner and no hired worker, `labour` undefined | source-verified | `src/farmbench/engine/scenario.ts#buildStartingState` (767-816: no `labour` key; `extendedSystems.wellbeing` at 802-808) | Holds for the canonical `standard` opening. |
| Owner hours/fatigue live in `extendedSystems.wellbeing` | source-verified | `src/farmbench/engine/state/types.ts` (212 `workedHoursToday`), `wellbeing-system.ts#OwnerWellbeingState` | Holds. |
| A persisted `W-owner` `WorkerState` is rejected | source-verified | `delegation.ts#assertOrgHierarchy` (145-152: throws `duplicate owner worker id` for an employed `W-owner`), called by `invariants-extra.ts#assertDelegationState` (680-681) from `invariants.ts` (149) | Holds for an *employed* owner record. An unemployed record would pass this check (not reachable through tools). |
| `workerAvailable` does not govern the owner | source-verified | `src/farmbench/engine/labor.ts#workerAvailable` (499-510) takes a `WorkerState`; the owner has none. Owner gates are `scheduler/index.ts#operatorQualifiedForOperation` (282-298, wellbeing fatigue >= 90) and `scheduler/capacity.ts#fatigueCapacityMultiplier` | Holds: separate authority, not `workerAvailable`. |
| No hire path creates a second owner | source-verified | `src/farmbench/tools/registry/labor.ts` hire handler (325-331: exact `requestedWorkerId === ORG_OWNER_ID` -> `WORKER_ID_RESERVED`; 342-356 role whitelist has no `owner`) | Holds for the exact id. |
| No promote/dismiss path removes or re-roles the owner | source-verified | `registry/labor.ts` `promote_worker` (775), `fire_worker` (1064-1069 `cannot fire the owner`); `delegation.ts#assignReport` (238 `INVALID_REPORT`) | Holds. |
| Owner labour is unpriced everywhere | source-verified | `labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` (513) is `0`; `#ownerLaborCostCents` (652-658) returns literal `0`; `#ownerWorkOutcome` (661-669) returns `costCents: 0` | Holds economically, but the constant is not actually read by the helper (see OWN-07). |
| `settleWorkerPay` posts no owner wage | source-verified | `labor.ts#settleWorkerPay` (399-441) has no id check; `labor-system.ts` (695-708) zeroes a `W-owner` record instead of settling it | Holds only because the owner is absent from `labour.workers`; the guard is caller-side (OWN-07). |

## Complete trace

| Layer | Exact symbol | What the engine does | Status |
|---|---|---|---|
| Tool/schema | no owner-specific tool; `get_owner_status` (`tools/registry/observe.ts` 1699-1711), `get_org_chart` (`tools/registry/delegation.ts` 120-132) | Read-only owner views | Exposed |
| Registration/availability | `TOOL_REGISTRY` unique-name assertion (`tools/registry.ts` 910-912); hire is gated by `externalLaborAllowed` | Owner id is never a tool role | Exposed |
| Handler | `registry/labor.ts` hire/promote/fire | Reject owner as target | Executed (guards) |
| Engine mutation | `orgChart`, `assertOrgHierarchy`, `managerFor` | Synthetic owner root, no stored record | Persisted only through `workerSeams` of hired hands |
| Scheduler/Night caller | `scheduler/index.ts` binds `W-owner`; `labor-system.ts#advanceOwnerWellbeingTick` settles the owner at Night | Owner is a live operator | Executed |
| Persisted state/invariants | `extendedSystems.wellbeing`; `assertDelegationState` | Wellbeing bounded 0-100, hours 0-24 | Holds |
| Observation | `observe.ts` 4650-4663 (`owner` block) | Publishes status, hours, span | Observable |
| Ledger/NAV settlement | no owner account posting found; `owner_equity` is capital only | Zero owner labour cost | Unpriced |
| Evidence class | source-verified throughout; runtime not re-probed | | |

## Findings

- OWN-14 (Low): the reserved-id guard is exact equality, so `W-owner ` (whitespace), `W-OWNER`, and the `CONTRACTOR` sentinel are accepted as ordinary hired-worker ids. The org chart still has exactly one owner, but worker listings can carry a lookalike id.

## Not verified

- No runtime probe of a provider session was authorized, so the agent-facing identity round trip (tool schemas rendered to a model) is not re-probed.
