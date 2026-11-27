# Stage 6: Pricing and reputation

Checks that the per-hive fee is the calibrated live price and cannot be caller-supplied.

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
| Exact source symbols | `registry-apiary-contracts.ts#pollinationOffers`; `calibrated-livestock.ts#CALIBRATED_APIARY#calibratedPollinationFeeCentsPerHive`; `apiary-quality.ts#buyerChannelGate` |

## Stage-specific reality

`feeCentsPerHive = max(1, round(calibratedPollinationFeeCentsPerHive() * bidFactor))` (`registry-apiary-contracts.ts:176-183`), where the helper returns the midpoint of `CALIBRATED_APIARY.pollinationContractCentsPerHive = {min:6500,max:9000}` = 7,750c (`calibrated-livestock.ts:341-346`) and `bidFactor = 0.9 + uniform(seed,'apiary',yearIndex,'pollination-bid',0)*0.2` (no seed → 1). No fee argument is read from the tool. The catalog's `pollination_fee_cents_per_colony = 5000` is not the consumer. `buyerChannelGate` (`apiary-quality.ts:867`) is a honey-sale capacity gate, not a pollination-fee gate.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| 7,750c calibrated midpoint with seeded bid factor | calibrated-livestock.ts:296-346; registry-apiary-contracts.ts:176-183 | source-verified | full |
| Caller cannot set fee | registry-apiary-contracts.ts:22-35,316-442 | source-verified | full |
| buyerChannelGate as fee gate | apiary-quality.ts:867-895 | source-verified | not applicable — prompt citation drift |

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

none recorded for this stage

## Stage verdict

Pricing authority is state/seed-derived; the catalog 5,000c figure is stale for this service.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
