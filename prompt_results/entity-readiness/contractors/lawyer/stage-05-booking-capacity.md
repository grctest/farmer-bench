# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional** (LAW-04: lifetime global cap).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| One trackable consultation | record `CONSULT-<year>-<day>-<index>` | source-verified: `src/farmbench/engine/consultation.ts:436-450` |
| Unique ids | index-based id; invariant rejects duplicates | source-verified: `consultation.ts:436-450`; `src/farmbench/engine/state/invariants-extra.ts:1444-1448` |
| Night counts down | resolves at the arrival ordinal | source-verified: `consultation.ts:527-545` |
| Ready on day 6, not sooner | arrival = request day + 6 | source-verified: `consultation.ts:415-418,527-545` |
| Duplicate/idempotency | requestKey and identical-brief window -> `DUPLICATE_CONSULT`; no double charge for the same key | source-verified: `consultation.ts:356-387` |
| Integer day arithmetic | absolute-day `addInfoDays`, wraps at 365 | source-verified: `src/farmbench/engine/info-state.ts#addInfoDays` |
| Global cap resets/prunes | **no** (24 lifetime) | source-verified: `consultation.ts:95,388-391,1412-1435` (LAW-04) |
| Per-specialist readout is per-year | **no** | source-verified: `src/farmbench/tools/registry/consultation.ts:188-195` (LAW-04) |
