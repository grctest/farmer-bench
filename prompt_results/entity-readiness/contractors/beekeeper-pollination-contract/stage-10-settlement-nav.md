# Stage 10: Settlement, ledger and NAV

Checks that the fee posts once at Night and that cash/NAV consume it.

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
| Exact source symbols | `bees.ts#createApiarySystem`; `apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`; `invariants-livestock.ts#assertApiaryContracts`; `ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun` |

## Stage-specific reality

`createApiarySystem` accumulates `pollinationCostCents` for accepted contracts in their window and posts one aggregated `contractor_expense` debit / `cash` credit (`bees.ts:1591-1609`), recomputing cash from the ledger (`:1697-1703`). Settlement kind `delivery` uses `feeCentsPerHive * fulfilledColonies * feeFactor`; `booking` uses `feeCentsPerHive * colonyIds.length * 0.25` (`apiary-booking-fee.ts:2`). `assertApiaryContracts` re-derives settlement cents by kind (`invariants-livestock.ts`). `scoreFarmRun` reads ledger-derived cash (`scoring.ts:968-1009`). No posting at accept, so no double-charge through two tool calls.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| One Night posting per settled contract | bees.ts:1591-1609 | source-verified | full |
| Cash recomputed from ledger | bees.ts:1697-1703 | source-verified | full |
| Risk string does not gate the amount | bees.ts:1533-1580 | source-verified | defect — H-2 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

H-1, H-2

## Stage verdict

Settlement is single-shot and invariant-checked; risk-string fidelity is the remaining gap.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
