# Stage 7: Service quality and gates

Checks that rented colonies reach the field and that shortfalls reduce pollination rather than silently succeeding.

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
| Exact source symbols | `bees.ts#rentedHivesForField#effectiveHives#requiredHivesPerAcre#createApiarySystem`; `apiary-gates.ts#contractBloomSpray#splitGate` |

## Stage-specific reality

Settlement requires a persisted seam field, a non-failed pollination-sensitive stand, flowering/GDD flowering, and `bloomOverlapDays > 0`; fulfilled colonies are counted only for living colonies (`bees.ts:1470-1490`). `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage` with `coverage = fulfilled/requiredHives` (`:1518-1529`), so short hives reduce the payable fee. `requiredHivesPerAcre` supplies per-crop requirements (`bees.ts:534`); `effectiveHives` excludes rented IDs (`:667-685`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Colonies land on contracted field through seams | bees.ts:686-710,1470-1490 | source-verified | full |
| Shortfall reduces fee/pollination | bees.ts:1518-1529 | source-verified | full |
| Spray-hazard gate on blooming field | apiary-gates.ts#contractBloomSpray; bees.ts:1495-1515 | source-verified | full |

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

H-2

## Stage verdict

Quality gates turn on persisted field and colony truth; no runtime yield delta measured.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
