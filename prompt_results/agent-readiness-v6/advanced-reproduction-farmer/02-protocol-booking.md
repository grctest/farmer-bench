# 2 — Protocol booking (prompt 70)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

| Gate | Evidence |
|---|---|
| Exposed | `schedule_sync_protocol` order 94.9, phase `M/A/E`, domain livestock (`tools/registry/advanced-reproduction.ts:18-45`). Description claims "Timed AI resolves on the next Night" — **false**: `SYNC_PROTOCOLS` (`engine/advanced-reproduction.ts:48`) gives `co_synch` 7d/38000¢/1.1, `ovsynch` 10d/32000¢/1.05, `presynch` 14d/26000¢/1.0 (findings AR-02). |
| Reachable | In `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts:733`) — hidden until livestock domain present; correct. No per-tool `available` predicate beyond that. |
| Schema | Handler reads `herdId/herd_id`, `protocolId/protocol_id` via `stringArgAny`. Provider fallback keys now include canonical `protocolId` via `REPRODUCTION_ID_ARG_KEYS` (`tools/input-schema-fallbacks.ts:253`) merged in `TOOL_ARG_KEYS_BY_NAME`. **No `REQUIRED_TOOL_ARGS` entry**: an empty call passes boundary validation and fails in-handler as `UNKNOWN_PRODUCT` (also the code for a bogus protocol id — misleading, non-specific). |
| Executed | `scheduleSyncProtocol` (`engine/advanced-reproduction.ts:158`): unknown herd → `UNKNOWN_HERD`; non-breedable (`breedable` l.124: dairy/beef/feedlot→cow, sheep→ewe) → `WRONG_SPECIES`; not `breedingReady` (age/condition/open, l.93-121) → `BREEDING_NOT_READY`; any incomplete protocol → `PRECONDITION_FAILED`; ≥8 lifetime records → `RECORD_CAP_EXCEEDED`; cash < cost → `INSUFFICIENT_FUNDS`. All rejections return original state (non-destructive). |
| Mutation/state | Appends record with correct year rollover: `aiYearIndex=floor((aiOrdinal-1)/365)`, `aiDay=aiOrdinal-aiYearIndex*365` (l.186-196) — the prompt's AR-02 sync clamp is **resolved** at this owner. ID `SYNC-{herdId}-Y{year}-{protocols.length+1}` unique only because completed records are retained forever (AR-05). |
| Ledger | `pay` (l.137): debit `veterinary`, credit `cash`; `finance.cashCents` re-derived from ledger balance. Balanced; posts once per booking. |
