# Stage 2 — Protocol booking (partially functional)

All three protocol IDs and the one-incomplete-protocol rule are live with engine-derived costs and balanced fees; the provider-facing schema does not admit `protocolId`, and the AI date is clamped at day 365.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Fail | source-verified | handler reads `protocolId`/`protocol_id` (`tools/registry/advanced-reproduction.ts:30`); no per-tool entry in `input-schema-fallbacks.ts`/`.json`; `protocolId` absent from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:678-880`) and from `V4_HANDLER_ARG_KEYS` (which has donor/recipient only) |
| Reachable | Pass | source-verified | phase M/A/E, livestock domain, `hasDomain` gate |
| Executed | Pass | source-verified | `scheduleSyncProtocol` `engine/advanced-reproduction.ts:150` |
| Effective | Pass | source-verified | `SYNC_PROTOCOLS` `advanced-reproduction.ts:40`: ovsynch 10d/32,000c/1.05, presynch 14d/26,000c/1.0, co_synch 7d/38,000c/1.1; `pay(...)` posts fee |
| Observable | Pass | source-verified | returns `{id, costCents}`; `id = SYNC-${herdId}-${year}-${day}` |
| Settled | Pass | source-verified | balanced veterinary/cash posting via `pay` |
| Repeatable | Partial | source-verified | `protocols.some(!completed) → PRECONDITION_FAILED`; cap `FOUNDATION_BOUNDS.maxSyncProtocols` |

## Trace

Gates in order: `UNKNOWN_PRODUCT`, `UNKNOWN_HERD`, `WRONG_SPECIES` (`breedable === null`), `BREEDING_NOT_READY` (`isBreedingReady`), `RECORD_CAP_EXCEEDED`, `PRECONDITION_FAILED` (unfinished protocol), `INSUFFICIENT_FUNDS`. Record `aiDay: Math.min(365, clock.day + profile.daysToAi)` with `aiYearIndex: clock.yearIndex`.

**Source-derived rollover defect:** a 14-day protocol booked on day 360 gets `aiDay = 365` of the same year, resolving after 5 days rather than 14; the documented 7/10/14-day interval is not honored across the year boundary. (Arithmetic only — no dispatcher path probed.)

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Exact protocol IDs and costs | source-verified | `advanced-reproduction.ts#SYNC_PROTOCOLS` :40 |
| One incomplete protocol per herd | source-verified | `scheduleSyncProtocol` :170 |
| `protocolId` missing from provider schema | source-verified | `input-schema-fallbacks.ts` (no per-tool entry; COMMON/V4 lists lack it) |
| AI-date clamp | source-verified (arithmetic) | `scheduleSyncProtocol` :~178 |

Findings: AR-01, AR-02. No runtime probe.
