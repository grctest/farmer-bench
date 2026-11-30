# Stage 2 — Protocol booking (advanced-reproduction farmer)

**Stage verdict: Partially functional.** Protocol booking charges and records correctly, but the provider schema omits `protocolId` (AR-01) and the AI date is clamped at year end (AR-02).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Exact protocol IDs ovsynch/presynch/cosynch with cost/interval/efficacy | `SYNC_PROTOCOLS` `engine/advanced-reproduction.ts:40` (10/14/7 days to AI; 32000/26000/38000 cents) | source-verified | pass |
| Breedable/open/condition gate; one unfinished protocol; cost posting | `scheduleSyncProtocol:150` | source-verified | pass |
| Handler reads `protocolId`/`protocol_id` | `tools/registry/advanced-reproduction.ts:30-42` | source-verified | pass |
| Provider schema omits `protocolId` | `input-schema-fallbacks.ts` (no per-tool entry; `COMMON_TOOL_ARG_KEYS:704` lacks key); `fallbackInputSchema` `registry.ts:256` closed | source-verified | AR-01 (High) |
| AI-year rollover clamp | `scheduleSyncProtocol` `advanced-reproduction.ts:182-183` (`Math.min(365, day + daysToAi)`) | source-verified | AR-02 (High) |

## Complete trace

- **Public tools / exact schema:** `schedule_sync_protocol` with protocol id and `herdId`/`herd_id`.
- **Registration / availability predicate:** `advancedReproductionToolEntries:16`, phase `M/A/E`, domain livestock; `availableToolsForState:715`.
- **Handler:** `protocolId = stringArgAny(input,'protocolId','protocol_id')`; `isSyncProtocolId` validation → `UNKNOWN_PRODUCT` on bad id.
- **Engine mutation:** `scheduleSyncProtocol:150` books one incomplete protocol, charges vet/cash, stamps `{aiYearIndex, aiDay}`.
- **Scheduler / Night caller:** `advanceReproductionNight:214` resolves on the AI date.
- **Persisted state / invariants:** bounded protocol records; `assertStateInvariants:115`.
- **Observation / alert:** pending AI publish; the active protocol id is in status.
- **Ledger / NAV:** balanced vet/cash posting.
- **Repeatability:** one incomplete protocol per herd; a second booking refused.

**AR-01 (High):** add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME` (`input-schema-fallbacks.ts:232`) with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id`. Positive: `exportToolSchemas()` admits all handler identifier spellings. Negative: an unknown key is still rejected; `herdId` remains admitted.
**AR-02 (High):** compute an absolute ordinal `yearIndex*365+day+daysToAi` and split back to `{aiYearIndex, aiDay}`. Positive: a presynch booked on day 360 resolves 14 days later in the next year. Negative: a mid-season protocol still resolves on its originally published day.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) AR-01, AR-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Historical stage analysis above is retained; no runtime probe was run.
