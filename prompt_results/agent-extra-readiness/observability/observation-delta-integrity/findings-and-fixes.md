# Findings and fixes — Observation-delta integrity

Lens: `observationDelta` reports only real notice/work-order/cash changes that reconcile to `buildObservation`, traced through the public tool surface. Re-verified against current `src/` this run with bun available; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| OD-01 | High | `navCents ?? 0` fabricates a NAV delta when one side is undefined (latent on live path) | OPEN — source-verified + runtime-probed |
| OD-02 | High | Bounded delta loses nested critical alerts/deadlines | OPEN — source-verified |
| OD-03 | Medium | Notice count is full while `changes.notices` is capped at 100 | OPEN — source-verified |
| OD-05 | Low | `ObservationDelta` does not reconcile the full `Observation` contract | OPEN — source-verified |
| OD-06 | Low | `recordChanges` uses `JSON.stringify` equality (key-order sensitive) | OPEN — source-verified |
| OD-04 | Low | `mode:"delta"` is undocumented on `get_observation` (live-caller premise resolved) | OPEN — source-verified |

**Open findings: 6 (2 High, 1 Medium, 3 Low).**

## Detail

### OD-01 — `navCents ?? 0` fabricates a NAV delta when one side is undefined (High; source-verified + runtime-probed)

- **source-verified** — `src/farmbench/engine/observe.ts:2817-2822` emits `navCents: (current.finance.navCents ?? 0) - (previous.finance.navCents ?? 0)`; `navCents` is optional at `observe.ts:1820`, and `observationDelta` is exported at `src/farmbench/public/engine-core.ts:113`.
- **runtime-probed** — a hand-built observation pair (current `navCents:500`, previous without `navCents`) returned `financeDelta.navCents === -500`.
- **Mitigation on the live path** — `buildObservation` populates NAV at `observe.ts:2567-2569` and `applyObservability` leaves `finance` untouched; the seed-1 dispatcher delta reconciled NAV exactly (0 change).
- **Fix** — emit a `navCents` delta only when both sides are numbers, or make the field required; add a unit test asserting absence when either side is undefined.

### OD-02 — Bounded delta loses nested critical alerts/deadlines (High; source-verified)

- **source-verified** — `src/farmbench/runner/dispatcher.ts:884-890` bounds the projected result; `src/farmbench/runner/dispatcher-transcript.ts:166-203` `decisionCriticalPreview` reads only top-level `deadlines`/`alerts`/`cashFlow`/`herdCare`; `observationDelta` nests alerts/deadlines under `changes` (`observe.ts:2824-2841`).
- **Impact** — a >512 KiB delta can drop the only approaching deadline or wake-worthy alert with only an opaque digest; the full-view path is protected, the delta path is not.
- **Fix** — make the critical extractor shape-aware (top-level and `changes.alerts/changes.deadlines`) or compute the critical slice before delta conversion.

### OD-03 — Notice count is full while `changes.notices` is capped at 100 (Medium; source-verified)

- **source-verified** — `observe.ts:2551` (`noticeCount: state.notices.length`), `src/farmbench/engine/observe-views.ts:17,3043` (cap 100, `noticesDropped`), `src/farmbench/engine/observe-alerts.ts#optionalChanges` (diffs capped arrays), `ObservationDelta` at `observe.ts:2251-2276` (no `noticesDropped`).
- **Impact** — `noticeCountDelta` can change with no visible `changes.notices`, and `noticesDropped` is disclosed only on the full view.
- **Fix** — carry `noticeCount`/`noticesDropped` in `ObservationDelta` and emit `noticesDroppedDelta`.

### OD-05 — `ObservationDelta` does not reconcile the full `Observation` contract (Low; source-verified)

- **source-verified** — `observe.ts:2251-2276` carries counts, finance and eight `changes` sets only; `capacity`, `cashFlow`, `pendingInputs`, `opportunities`, `readiness` and `noticesDropped` have no delta counterpart.
- **Impact** — a delta-mode agent can miss a newly critical payable wall or capacity change.
- **Fix** — add deltas for decision-critical scalar slices or require a full refresh when `changes` is non-empty.

### OD-06 — `recordChanges` uses `JSON.stringify` equality (Low; source-verified)

- **source-verified** — `src/farmbench/engine/observe-alerts.ts:1566` decides `changed` by `JSON.stringify(oldRecord) !== JSON.stringify(record)`. Current builders emit stable key order, but an external producer could trigger phantom changes.
- **Fix** — compare with `canonicalHash` (`src/farmbench/core/canonical.ts#canonicalHash`) consistent with the hash-order contract.

### OD-04 — `mode:"delta"` is undocumented (Low; source-verified) — live-caller premise resolved

- **Resolved stale premise** — the prompt suspected no live caller; the live chain is `registry/observe.ts:302-324` → `dispatcher.ts:884-890` → `dispatcher-transcript.ts:49-55,94` (`observationDelta` at line 94). Delta mode is real but opt-in.
- **Residual gap** — the tool description at `registry/observe.ts:306` does not mention `mode`, so an agent cannot discover delta reads.
- **Fix** — add `mode` to the schema/description and document the baseline-refresh semantics.

## Now-fixed items (previous claims that no longer hold)

- " observationDelta has no live caller in src/ " — **fixed/resolved**: live caller confirmed at `dispatcher-transcript.ts:94` and runtime-probed through `get_observation {mode:'delta'}`.
- " bun is not available so no fixed-seed probe can run " — **resolved**: `/workspace/.bun/bin/bun` (v1.4.5) executed the seed-1 dispatcher probe; see `evidence/seed1-delta-probe.md`.

## Verification method

- **source-verified** — direct reads of the cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — `/workspace/.bun/bin/bun` v1.4.5, `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-seed1`, `seed=1`, `createRun → createSession → invokeTool`. No live model provider invoked; no files outside this folder changed.
- **committed-artifact** — `evidence/seed1-delta-probe.md`.
