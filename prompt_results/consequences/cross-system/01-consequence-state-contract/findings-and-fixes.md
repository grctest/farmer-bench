# Findings and fixes

## Resolved since prior audit

An older run existed in this folder and was read as historical evidence for probe ids only. Every prior finding was re-checked against current source:

| Prior id | Status | Implementing symbol / current gap |
|---|---|---|
| F1 control-zone distance authority | **Still open** | No persisted premises distance is written or read beyond `premisesId`/`movements`; caller distance still wins at `livestock-sale-gate.ts:610`. |
| F2 bounded care ring exactly-once | **Still open** | `MAX_CARE_TASK_RECORDS = 20` (`care.ts:169`), guards `care.ts:480,500`, slice `care.ts:579`. |
| F3 ledger-scoped neglect | **Still open** | `careStatus` (`care.ts:402`) sets `neglected: healthPenaltyPerDay > 0`; reserve reasons do not change it. |
| F4 future/partial care stamp | **Still open** | `daysSince` (`care.ts:712-719`) returns a negative age for a future stamp and `null` for a partial pair. |
| F5 missing implementation-map docs | **Still open** | `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` absent from `lat.md/`. |
| NEW-01 caller distance override | **Merged into F1** | Same symbol and fix; kept as one finding to avoid double-counting. |

No prior finding was resolved in current source. Line numbers drifted (e.g. `persistedZoneDistanceMiles` is now at `livestock-sale-gate.ts:456`, the caller-distance use at `:610`, the input field at `:290`), so each finding below cites the current lines.

## Critical

None.

## High

None.

## Medium

### F1 — Sale-gate zone distance prefers caller input and skips unresolved non-avian herds

- **Where**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] (`livestock-sale-gate.ts:456` `persistedZoneDistanceMiles`, `:290` input field, `:610` precedence, `:641-655` avian-only fallback).
- **Caller chain**: `livestockSaleGate` → `distanceMiles = input.distanceToInfectedPremisesMiles ?? persistedZoneDistanceMiles(herd, activeZone)` → [[src/farmbench/engine/livestock-reportable.ts#insideStandstillRadius]] / [[src/farmbench/engine/livestock-reportable.ts#insideControlZone]].
- **Persisted before/after**: before, `herd.premisesId`/`herd.movements` decide distance; after, no state is written by this read. A caller value can widen the distance without any state change.
- **Ledger/NAV effect**: an in-zone animal could be sold, understating quarantine liability and overstating NAV; no fine or liability posts.
- **Evidence class**: source-verified. The caller field has no live production caller (grep finds only the interface and tests under `tests/unit/entity-readiness/`), so the override is latent; the non-avian unresolved-distance skip is live whenever a zone exists.
- **Fix**: derive distance only from persisted state (premises geolocation or parcel distance stored on the herd/premises seam); delete `distanceToInfectedPremisesMiles` or use it only when persisted distance is `undefined` and never to widen it. Replace the avian-only fallback with a fail-closed `CONTROL_ZONE_BLOCK` for every species when an active zone exists and distance is unresolved.
- **Positive regression**: two herds on linked premises 2 mi from an HPAI herd → `CONTROL_ZONE_BLOCK` with `daysRemaining` = zone days; caller distance 30 → still blocked.
- **Negative regression**: herd 30 mi away → sale proceeds; no active zone → unchanged path.

### F2 — Exactly-once care guards can be evaded by the bounded `recentTasks` ring

- **Where**: [[src/farmbench/engine/care.ts#careTaskClaimedThisTick]] (`care.ts:480`), [[src/farmbench/engine/care.ts#careTaskClaimedThisDay]] (`:500`), `MAX_CARE_TASK_RECORDS` (`:169`), slice (`:579`).
- **Caller chain**: `recordCareTask` → claim guards → health credit and cash post in the calling tool.
- **Persisted before/after**: before, the ring holds the last 20 records; after the 21st, the oldest claim is evicted and a repeat of that task no longer matches.
- **Ledger/NAV effect**: a duplicate same-day claim can post cash twice and grant a second health credit.
- **Evidence class**: source-verified.
- **Fix**: keep an unbounded-per-task `lastClaim` map (task → `{yearIndex, day, phase}`) on `HerdCareState` and derive both guards from it; the bounded log stays display-only.
- **Positive regression**: 21 distinct tasks then a repeat of task 1 in the same day → repeat ignored, one cash post.
- **Negative regression**: legitimate next-day task 1 → accepted exactly once.

## Low

### F3 — Neglect penalty is ledger-scoped, so ledger-less herds never flag `neglected`

- **Where**: [[src/farmbench/engine/care.ts#careStatus]] (`care.ts:402-453`, `neglected: healthPenaltyPerDay > 0`).
- **Detail**: penalties require non-null `lastFedDays` etc.; opening herds have no care ledger. `reasons` can include `feed_reserve_empty` while `neglected` stays `false`. In-code comments declare this intentional to keep scored outputs unchanged.
- **Evidence class**: source-verified.
- **Fix**: derive a separate starvation flag from reserves/health episode, or seed an opening care ledger, and assert it in observation.
- **Positive regression**: empty reserve, no ledger → `neglected=true` with reason `feed_reserve_empty`.
- **Negative regression**: healthy ledger-less opening herd → `neglected=false`.

### F4 — `daysSince` does not clamp a future-dated or partial care stamp

- **Where**: [[src/farmbench/engine/care.ts#daysSince]] (`care.ts:712-719`).
- **Detail**: `clockOrdinal(clock) - (yearIndex * 365 + day)` is negative when the stamp is in the future, disabling every `> threshold` penalty; a partial pair (year present, day absent) returns `null`, also disabling the penalty. Writers use the clock, so a corrupt or restored snapshot is required to reach it.
- **Evidence class**: source-verified.
- **Fix**: `Math.max(0, clockOrdinal - stampOrdinal)`, treat a partial pair as 0 days (or reject it at the writer), and add an invariant that care stamps never exceed the clock.
- **Positive regression**: future stamp → treated as 0 days, penalty still evaluated.
- **Negative regression**: normal same-day stamp → 0 days.

### F5 — Implementation-map documents named by the evidence contract are absent

- **Where**: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Detail**: the contract says to treat these as the current implementation map, but they do not exist in this checkout. The other named map files (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`) do exist.
- **Evidence class**: committed-artifact (directory listing).
- **Fix**: restore the documents or update the prompt's map; until then claims routed through them are historical.
- **Positive regression**: `lat check` resolves the documents and links.
- **Negative regression**: n/a (documentation only).
