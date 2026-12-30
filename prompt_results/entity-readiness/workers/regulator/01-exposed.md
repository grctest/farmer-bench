# Stage 1 — Identity and catalog

## Scope

`regulator` is the compliance/reputation counterparty (`COUNTERPARTY.regulator`). This stage
verifies that the identity exists as a real counterparty key, is persisted, is seeded at opening,
and is not a hard-coded display label.

## Evidence matrix

| Gate | Tool / symbol | Detail | Evidence class | Result |
|---|---|---|---|---|
| Identity | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (line 35) | `regulator: 'regulator'` is a member of the published counterparty key table | source-verified | pass |
| Seeded state | `src/farmbench/engine/reputation.ts#createReputationState` (517–526) | Pre-seeds every `Object.values(COUNTERPARTY)` with `defaultCounterpartyReputation()` (`DEFAULT_REPUTATION_SCORE = 50`, line 65) | source-verified | pass |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` (805–810) | `reputation: createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbour keys])` | source-verified | pass |
| Catalog | `src/farmbench/catalog/data/community/neighbours.json`, `landlords.json` | No `regulator` row in either catalog; `regulator` is an abstract reputation key, not a neighbour/lessor record | source-verified | pass (by design; see REG-02) |
| Persisted, not a label | `src/farmbench/engine/state/community-state.ts#ReputationState` | `state.reputation.counterparties['regulator']` holds `score`, `violations`, `defaults`, `lastReason`, timestamps | source-verified | pass |
| Invariant | `src/farmbench/engine/state/invariants-community.ts#assertReputation` (199–230) | Validates every record is integer-bounded 0..100 and non-negative counters | source-verified | pass |
| Discovery read | `src/farmbench/tools/registry/community.ts#get_reputation` (order 83) | Returns `id: 'regulator'` record with `band` when called with `counterpartyId: 'regulator'` | source-verified | pass |
| Discovery alert | `src/farmbench/tools/registry/compliance.ts#file_report` (order 34), `src/farmbench/engine/compliance.ts#complianceRequirements` (977–1030) | Compliance requirements name `file_report` as the filing enabling tool; no display-only regulator name exists | source-verified | pass |

## Complete trace

1. `TOOL_REGISTRY` is built from `orderedTools` (`src/farmbench/tools/registry.ts`); `TOOL_BY_NAME`
   asserts unique tool names at construction, so there is no shadow/second `get_reputation` or
   `file_report` registration.
2. `providerVisibleTools()` keeps both tools (`isAgentAdmitted`, no `placeholder`, no
   `agentSafe:false`).
3. `buildStartingState` (`scenario.ts:805`) calls `createReputationState` with every
   `COUNTERPARTY` value, so `state.reputation.counterparties.regulator` exists at opening with
   score 50.
4. `get_reputation` (`community.ts:428–490`) reads `getCounterpartyReputation(state,
   counterpartyId)`; the `regulator` key resolves through the persisted state rather than a
   literal label.
5. `assertStateInvariants` (`invariants.ts:196`) runs `assertReputation` on the graph.
6. The observation also exposes the same record through the `reputation[]` array
   (`observe-views.ts:8099–8110`) and the derived `regulatorStanding` slice (stage 6).

## Findings

- **REG-02 (Low, open):** the regulator has no named catalog contact; the key is abstract. This is
  a presentation/catalog enrichment gap rather than a loop defect.

## Status

**Pass.** Identity, seeding and persistence are source-verified. Evidence class: `source-verified`
only; no runtime probe was executed (operator authorization was not given).
