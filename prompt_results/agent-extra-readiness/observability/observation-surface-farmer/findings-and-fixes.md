# Findings and fixes

Ranked by severity. Every finding cites a file/symbol with its live-caller chain. Runtime was not re-probed.

## Critical

None.

## High

None.

## Medium

### OS-01: readiness alternative-path fields are declared but never populated

Re-verified: declarations only at `src/farmbench/engine/observe.ts:1241-1242,1366-1367,2446-2447`; a repo-wide grep finds no assignment to these fields (other `alternatives` hits are unrelated locals in `engine/info-network.ts:296-305` and schema helpers in `tools/registry.ts`). The helpers named by the fix all exist (`WORK_ORDER_OPERATIONS` `engine/scheduler/work-orders.ts:70`, `operatorQualifiedForOperation` `engine/scheduler/index.ts:278`, `careDutyCoverage` `engine/care.ts:761`, `CARE_TASK_SPECS` `engine/care.ts:58`, `ownerStatusPayload` `engine/wellbeing-system.ts:389`) (source-verified).

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#HerdCareObservation` (`observe.ts:1366-1367`), `#CrewReadinessObservation` (`observe.ts:1241-1242`), `Observation.owner` (`observe.ts:2446-2447`).
- Why: a grep over `src/farmbench` finds only these three declarations and no assignment. `crewReadiness` (`observe-views.ts:3060-3128`) and `herdCare` (`observe-views.ts:3161-3185`) never set them. When a capability is blocked (injury, missing certification), readiness names no usable alternative, so the record is advisory-only.
- Exact fix: in `observe-views.ts` `crewReadiness`, compute `blockedCapabilities` from `worker.injury`/qualification gaps and `alternatives` from `WORK_ORDER_OPERATIONS` filtered by `operatorQualifiedForOperation(state, worker.id, op)`. In `herdCare`, populate them from `careDutyCoverage`/`CARE_TASK_SPECS` for each due reason. In `observe.ts` owner block, populate from `ownerStatusPayload` capability fields.
- Positive regression: a worker with a milking injury but a parlor-qualified peer shows `blockedCapabilities:['milking']`, `alternatives` containing the peer operation/tool.
- Negative regression: a fully healthy, fully qualified crew row omits both fields (no fabricated blockers).

### OS-02: two pending-input views disagree inside one observation

Re-verified: top-level selector filters `kind === 'input_delivery'` with a string product and quantity > 0 (`src/farmbench/engine/observe-views.ts:2906-2918`); v6 `logistics.pendingInputs` counts `input_order` + `fuel_delivery` (`engine/observe.ts:295-298`); `fuel_delivery` scheduled items are created at `tools/registry/machinery-logistics.ts:1224` (source-verified).

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts#buildObservationContext` (`observe-views.ts:2906-2918`) vs `src/farmbench/engine/observe.ts#v6ObservationViews` (`observe.ts:295-298`).
- Why: the top-level `Observation.pendingInputs` includes only `kind === 'input_delivery'` with a string product and quantity > 0; the v6 `logistics.pendingInputs` counts `input_order` and `fuel_delivery`. Fuel deliveries created as `fuel_delivery` (`machinery-logistics.ts:1224`) are paid-but-undelivered but invisible at the top level.
- Exact fix: extract one `pendingInputRows(state)` selector that includes `input_delivery`, `fuel_delivery` (productId `diesel`) and any `input_order`, and call it from both places.
- Positive regression: a paid diesel delivery appears in the top-level list and in `v6.logistics.pendingInputs`; the two counts are equal.
- Negative regression: a scheduled item of an unrelated kind (e.g. a coop capital call) is absent from both.

## Low

### OS-03: synthetic cold-exposure notices bypass the notice cap and its counts

Disposition: **Superseded by notice-cap NC-02** - same root cause (`notices: [...notices, ...coldExposureNotices]` at `src/farmbench/engine/observe.ts:3256` vs `noticeCount: state.notices.length` at `:3255`); the canonical fix lives in `prompt_results/agent-extra-readiness/observability/notice-cap/findings-and-fixes.md#NC-02`. Re-verified at current lines (source-verified).

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3255-3258`) with `observe-views.ts:3495-3542`.
- Why: `noticeCount` is `state.notices.length`, `noticesDropped` and `actionableNotices` are computed from `allNotices`, then `coldExposureNotices` are appended after the slice. The visible `notices` array can therefore exceed `MAX_OBSERVED_NOTICES` (100), can exceed `noticeCount`, and its extra entries are not counted as actionable.
- Exact fix: add cold-exposure notices to `allNotices` before the actionable/passive split and slicing, or exclude them from the capped list and expose them under a separate advisory field.
- Positive regression: with 60 cold-exposure comparators and 90 state notices, `notices.length <= 100` and `noticeCount - notices.length === (noticesDropped ?? 0)`.
- Negative regression: no cold-exposure machines means identical output to today.

## New findings (enhancement pass)

### NEW-01: observation cache key omits transcript `phase` and `promptFingerprint`

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#observationCacheKey` (`observe.ts:703-730`), `#TranscriptObservation` (`observe.ts:1515-1522`)
- Why: The key hashes transcript entries as `${tick}:${round}:${errorCode}:${toolCalls}` but `TranscriptObservation` also carries `phase` and an optional `promptFingerprint`. Two transcript arrays that differ only in those fields produce the same key, so `cachedObservation` can return an observation rendered from a different transcript - the exact stale-content failure the key comment says it is guarding against. Stage 7's "full transcript" claim is therefore overstated.
- Fix: Include every `TranscriptObservation` field in the per-entry key (or hash `JSON.stringify(entries)`).
- Positive regression: two transcripts identical except one entry's `phase`/`promptFingerprint` produce different cache keys and different observations.
- Negative regression: identical transcripts still hit the cache; the 16-entry FIFO eviction is unchanged.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| OS-01 | Confirmed (source-verified; all helpers named by the fix exist) |
| OS-02 | Confirmed (source-verified at current lines) |
| OS-03 | Superseded by notice-cap NC-02 (same root cause) |
| NEW-01 | New - Low - cache key misses transcript phase/fingerprint |

Counts: 2 confirmed / 0 corrected / 0 invalidated / 1 new; 1 superseded (OS-03 -> NC-02). No fix collision: OS-01 is local to readiness projection, OS-02 introduces one shared pending-input selector, and NEW-01 changes only the cache key. Runtime not re-probed.
