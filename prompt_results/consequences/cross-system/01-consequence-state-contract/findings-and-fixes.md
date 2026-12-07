# Findings and fixes

## Resolved since prior audit
No prior cross-system audit exists for this prompt id (`prompt_results/consequences/cross-system/01-...`
was absent before this run), so there are no old findings to resolve or re-open. Related audits under
`prompt_results/consequences/{animals,crops,equipment}` are separate prompt ids and were not folded here.

## Critical
None.

## High
None.

## Medium

### F1 — Control-zone/standstill propagation depends on caller distance for unlinked herds
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:385-398`), used at `:537-580`.
- **Caller chain**: `livestockSaleGate` → `persistedZoneDistanceMiles` → `insideStandstillRadius`/`insideControlZone`.
- **Persisted before/after**: before, `herd.movements`/`premisesId` decide distance; after, no state is written by the read.
- **Ledger/NAV effect**: a missed block lets an infected-zone animal be sold, understating liability and overstating NAV.
- **Evidence class**: source-verified.
- **Fix**: persist premises geolocation (or parcel distance) and derive `distanceMiles` from state; never accept a caller-only distance for the control-zone branch. Fall back to `CONTROL_ZONE_BLOCK` for all species when an active zone exists and distance is unresolved, not only avian.
- **Positive regression**: two herds on linked premises 2 mi from an HPAI herd → CONTROL_ZONE_BLOCK, `daysRemaining` = zone days.
- **Negative regression**: herd 30 mi away → OK; avian herd with unresolved distance → CONTROL_ZONE_BLOCK.

### F2 — Exactly-once care guards can be evaded by the bounded `recentTasks` ring
- **Where**: `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` (`:169`), `#careTaskClaimedThisTick` (`:480`), `#careTaskClaimedThisDay` (`:500`), slice at `:579`.
- **Caller chain**: `recordCareTask` → `careTaskClaimedThisTick`/`careTaskClaimedThisDay` → health credit and (in the calling tool) cash post.
- **Persisted before/after**: before, 20 recent records; after, the 21st evicts the first, so a repeated task no longer matches.
- **Ledger/NAV effect**: a duplicate claim can post cash twice and grant a second health credit in one day.
- **Evidence class**: source-verified.
- **Fix**: keep an unbounded-per-task `lastClaim` map (task → `{yearIndex, day, phase}`) on `HerdCareState` and derive both guards from it; the bounded log stays for display only.
- **Positive regression**: 21 distinct tasks then a repeat of task 1 in the same day → repeat ignored.
- **Negative regression**: legitimate next-day task 1 → accepted exactly once.

## Low

### F3 — Neglect penalty is ledger-scoped, so ledger-less herds never flag `neglected`
- **Where**: `src/farmbench/engine/care.ts#careStatus` (`:402-453`).
- **Detail**: penalties require non-null `lastFedDays` etc.; the opening herds have no ledger. `reasons` can include `feed_reserve_empty` while `neglected` stays `false`.
- **Evidence class**: source-verified (behaviour documented in-code as intentional).
- **Fix**: derive a separate starvation flag from reserves/health episode, or seed an opening care ledger, and assert it in observation.
- **Positive regression**: empty reserve, no ledger → `neglected=true` with reason `feed_reserve_empty`.
- **Negative regression**: healthy ledger-less opening herd → `neglected=false`.

### F4 — `daysSince` does not clamp a future-dated stamp
- **Where**: `src/farmbench/engine/care.ts#daysSince` (`:711-719`).
- **Detail**: a stamp later than the clock yields a negative age, which disables every `> threshold` penalty. Normal writers use the clock, so this needs a corrupt/restored snapshot to reach.
- **Evidence class**: source-verified.
- **Fix**: `Math.max(0, clockOrdinal - stampOrdinal)` and add an invariant that care stamps never exceed the clock.
- **Positive regression**: future stamp → treated as 0 days, penalty still evaluated.
- **Negative regression**: normal same-day stamp → 0 days.

### F5 — Implementation-map documents named by the evidence contract are absent
- **Where**: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Detail**: the contract says to treat these as the current implementation map, but they do not exist in this checkout.
- **Evidence class**: committed-artifact (absence verified by directory listing).
- **Fix**: restore the documents or update the prompt's map. Until then, claims routed through them are historical.
- **Positive regression**: `lat check` sees the docs and links resolve.
- **Negative regression**: n/a (documentation only).
