# Stage 1: Identity, service ID and discovery

Checks that the neighbour apiary is discoverable but not itself a bookable specialist.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `manage_bees` (order 82, domain `apiary`, phase M/A/E) dispatch in `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` routes actions `offers`, `accept_contract`, `inspect_contracts`, `cancel_contract` to `manageApiaryContracts`; no separate apiary-contract tool is registered. |
| Exported schema | `manage_bees` has no hand-written inputSchema; registry fallback admits `action`, `offerId`, `hiveCount`, `fieldId`, `cropId` via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:678-834`). Handler validates `hiveCount` as a positive safe integer only in `accept_contract` (`registry-apiary-contracts.ts:384-390`). |
| Registration / availability | Exactly one `manage_bees` registration repo-wide (`tools/livestock/apiary.ts:45`); `TOOL_BY_NAME` enforces uniqueness. No `available`/`prerequisite` predicate; apiary actions appear wherever the tool is phase-available. |
| Handler | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`, with private `pollinationOffers` (`:67`), `pollinationOfferKey` (`:50`) and accept branch (`:316-470`). |
| Engine mutation | `accept_contract` appends one `ApiaryPollinationContract` with bounded colony IDs and upserts `apiarySeams` field bindings; no ledger entry at signing. Night settlement in `src/farmbench/engine/bees.ts#createApiarySystem` flips status to `settled`, posts the fee and moves standing. |
| Scheduler / Night caller | `createApiarySystem` is wired in `src/farmbench/engine/systems.ts#createStandardSystems` and runs in the `apiary` slot of `CANONICAL_SYSTEM_ORDER`. |
| Persisted state / invariants | `state.apiaryContracts` and `state.apiarySeams`; `assertApiaryContracts` in `invariants-livestock.ts` validates settlement kind, fee arithmetic, unique colonies and year overlap; reached from `assertStateInvariants`. |
| Observation / alert | `offers` action returns offer rows with startDay/endDay, fee, maxHives and settlementRisk; `inspect_contracts` returns persisted contracts; apiary observations publish bloom/colony state. |
| Ledger / NAV settlement | Night posting `contractor_expense` debit / `cash` credit in `bees.ts:1591-1609`; full fee factor when colonies delivered, `POLLINATION_BOOKING_FEE_SHARE = 0.25` when none (`apiary-booking-fee.ts:2`). Cash recomputed from ledger (`bees.ts:1697-1703`). |
| Exact source symbols | `catalog/data/community/neighbours.json#neighbour-apiary`; `reputation.ts#COUNTERPARTY`; `tools/livestock/apiary.ts#invokeApiaryTool#apiaryToolEntries` |

## Stage-specific reality

`src/farmbench/catalog/data/community/neighbours.json:29-36` defines `neighbour-apiary`, name 'Willow Creek Apiary', `kind: 'beekeeper'`, `distance_km: 0.6`, `bearing: 'west'`, `standing: 50`. `COUNTERPARTY.beekeeper` is a reputation key (`reputation.ts:35`), not a specialist entry. The booking surface is `manage_bees` actions through `manageApiaryContracts`; no alias books the apiary as a generic provider.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Named neighbour with standing/distance | neighbours.json:29-36 | source-verified | full |
| Not a bookable specialist; real service via manage_bees | reputation.ts#COUNTERPARTY; apiary.ts:34-50 | source-verified | full |
| Prompt's `manageApiaryContracts` tool entry | repo-wide: one `manage_bees` tool only | source-verified | partial — L-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

L-1

## Stage verdict

Identity is discoverable and correctly classified as a counterparty; the action router, not a separate tool, is the booking surface.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
