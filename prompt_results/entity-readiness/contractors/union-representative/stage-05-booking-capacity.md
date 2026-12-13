# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional** (UN-01: lifetime global cap).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| One trackable consultation | record `CONSULT-<year>-<day>-<index>` | source-verified: `src/farmbench/engine/consultation.ts:436-450` |
| Unique ids | index-based; invariant rejects duplicates | source-verified: `consultation.ts:436-450`; `src/farmbench/engine/state/invariants-extra.ts:1444-1448` |
| Night counts down | resolves at arrival | source-verified: `consultation.ts:527-545` |
| Ready on the next night | arrival = request day + 1 | source-verified: `consultation.ts:415-418` |
| Duplicate/idempotency | requestKey and identical-brief window -> `DUPLICATE_CONSULT`; same-day duplicate booking deduped by requestKey (prior H-2) | source-verified: `consultation.ts:356-387` |
| Integer day arithmetic | absolute-day `addInfoDays` | source-verified: `src/farmbench/engine/info-state.ts#addInfoDays` |
| Global cap resets/prunes | **no** (24 lifetime) | source-verified: `consultation.ts:95,388-391,1412-1435` (UN-01) |
| Per-specialist readout per-year | **no** | source-verified: `src/farmbench/tools/registry/consultation.ts:188-195` (UN-01) |
