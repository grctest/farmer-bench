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
- **Re-verified**: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:385-398`), consumed at `:537-580` (source-verified).
- **Improved fix**: also delete or demote `LivestockSaleGateInput.distanceToInfectedPremisesMiles` (`livestock-sale-gate.ts:284`). At `:538-540` it takes precedence over the persisted distance, so any future caller can widen the distance even for a linked herd. If a caller value must remain, use it only when `persistedZoneDistanceMiles` returns `undefined`, never to widen persisted truth. This is the same shared-gate fix as `03 F1` and `04 F2`; apply it once in the gate.
- **Positive regression (added)**: linked herd 2 mi from the zone with caller `distanceToInfectedPremisesMiles: 30` → CONTROL_ZONE_BLOCK (caller cannot widen persisted truth).

### F2 — Exactly-once care guards can be evaded by the bounded `recentTasks` ring
- **Where**: `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` (`:169`), `#careTaskClaimedThisTick` (`:480`), `#careTaskClaimedThisDay` (`:500`), slice at `:579`.
- **Caller chain**: `recordCareTask` → `careTaskClaimedThisTick`/`careTaskClaimedThisDay` → health credit and (in the calling tool) cash post.
- **Persisted before/after**: before, 20 recent records; after, the 21st evicts the first, so a repeated task no longer matches.
- **Ledger/NAV effect**: a duplicate claim can post cash twice and grant a second health credit in one day.
- **Evidence class**: source-verified.
- **Fix**: keep an unbounded-per-task `lastClaim` map (task → `{yearIndex, day, phase}`) on `HerdCareState` and derive both guards from it; the bounded log stays for display only.
- **Positive regression**: 21 distinct tasks then a repeat of task 1 in the same day → repeat ignored.
- **Negative regression**: legitimate next-day task 1 → accepted exactly once.
- **Re-verified**: `MAX_CARE_TASK_RECORDS = 20` (`care.ts:169`), guards at `:480-511`, slice at `:579` (source-verified). The ring is exposed by `recentCareTasks` and validated by `invariants-community.ts:238` as display state, so the proposed unbounded `lastClaim` map fits the existing invariants.

## Low

### F3 — Neglect penalty is ledger-scoped, so ledger-less herds never flag `neglected`
- **Where**: `src/farmbench/engine/care.ts#careStatus` (`:402-453`).
- **Detail**: penalties require non-null `lastFedDays` etc.; the opening herds have no ledger. `reasons` can include `feed_reserve_empty` while `neglected` stays `false`.
- **Evidence class**: source-verified (behaviour documented in-code as intentional).
- **Fix**: derive a separate starvation flag from reserves/health episode, or seed an opening care ledger, and assert it in observation.
- **Positive regression**: empty reserve, no ledger → `neglected=true` with reason `feed_reserve_empty`.
- **Negative regression**: healthy ledger-less opening herd → `neglected=false`.
- **Re-verified**: `src/farmbench/engine/care.ts#careStatus` (`:402-453`); `neglected: healthPenaltyPerDay > 0` (`:449`) while `feed_reserve_empty` is pushed into `reasons` (`:435-437`) (source-verified).

### F4 (Low, corrected) — `daysSince` does not clamp a future-dated stamp
- **Where**: `src/farmbench/engine/care.ts#daysSince` (`:711-719`).
- **Detail**: a stamp later than the clock yields a negative age, which disables every `> threshold` penalty. Normal writers use the clock, so this needs a corrupt/restored snapshot to reach.
- **Evidence class**: source-verified.
- **Fix**: `Math.max(0, clockOrdinal - stampOrdinal)` and add an invariant that care stamps never exceed the clock.
- **Positive regression**: future stamp → treated as 0 days, penalty still evaluated.
- **Negative regression**: normal same-day stamp → 0 days.
- **Correction**: the current symbol is `src/farmbench/engine/care.ts#daysSince` (`:712-719`), not `:711-719` (source-verified). The negative-age behaviour is unchanged.
- **Scope addition**: a partial stamp pair (yearIndex present, day absent, or vice versa) also returns `null` (`care.ts:717`), silently disabling the penalty exactly like a future stamp; each half is declared separately optional (`src/farmbench/engine/state/herd-care-state.ts:62-63`).
- **Improved fix**: clamp with `Math.max(0, clockOrdinal - stampOrdinal)`, treat a partial pair as 0 days (or reject it at the writer), and add the invariant that care stamps never exceed the clock.

### F5 — Implementation-map documents named by the evidence contract are absent
- **Where**: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Detail**: the contract says to treat these as the current implementation map, but they do not exist in this checkout.
- **Evidence class**: committed-artifact (absence verified by directory listing).
- **Fix**: restore the documents or update the prompt's map. Until then, claims routed through them are historical.
- **Positive regression**: `lat check` sees the docs and links resolve.
- **Negative regression**: n/a (documentation only).
- **Re-verified**: all four files are absent from `lat.md/` in this checkout (directory listing plus per-file glob, committed-artifact). The contract's other named map files (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`) do exist.

## New findings (enhancement pass)

### NEW-01 (Low) — Caller-supplied distance overrides persisted zone distance
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:538-540`), input field at `:284`.
- **Caller chain**: `livestockSaleGate` → `input.distanceToInfectedPremisesMiles ?? persistedZoneDistanceMiles(herd, activeZone)`. No current caller supplies the field (grep finds only the interface declaration and this use), so the path is latent rather than live.
- **Persisted before/after**: no write; the read prefers the caller value over `premisesId`/`movements`.
- **Ledger/NAV effect**: if a caller ever supplies an inflated distance, an in-zone animal becomes sellable, understating quarantine liability and overstating NAV.
- **Evidence class**: source-verified (latent path).
- **Fix**: drop the field, or use it only when `persistedZoneDistanceMiles` returns `undefined`; if both exist, assert the caller value does not exceed the persisted one.
- **Positive regression**: linked herd 2 mi from an active zone with caller distance 30 → CONTROL_ZONE_BLOCK.
- **Negative regression**: unresolved distance, no caller value, avian herd → CONTROL_ZONE_BLOCK; non-avian herd unchanged (F1).

## Enhancement pass summary
- F1 Confirmed (source-verified) — shared-gate fix also proposed by `03 F1` / `04 F2`.
- F2 Confirmed (source-verified).
- F3 Confirmed (source-verified).
- F4 Corrected (line drift `:712-719`; partial-stamp scope added; severity stays Low).
- F5 Confirmed (all four implementation-map docs absent).
- NEW-01 added (Low).
- Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new.
