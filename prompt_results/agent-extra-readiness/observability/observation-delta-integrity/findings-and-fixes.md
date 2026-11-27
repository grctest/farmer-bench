# Findings and fixes — Observation-delta integrity

Lens: `observationDelta` reports only real notice/work-order/cash changes that reconcile to `buildObservation`, traced through the public tool surface.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| OD-01 | High | `navCents ?? 0` fabricates a NAV delta when one side is undefined | Source-verified + runtime-probed |
| OD-02 | High | Bounded delta loses its nested critical alerts/deadlines | Source-verified |
| OD-03 | Medium | Notice count is full while `changes.notices` is capped at 100 | Source-verified |
| OD-04 | Medium | Stale claim: `observationDelta` does have a live caller | Source-verified (claim corrected) |
| OD-05 | Low | `ObservationDelta` does not reconcile the full `Observation` contract | Source-verified |
| OD-06 | Low | `recordChanges` uses `JSON.stringify` equality (key-order sensitive) | Source-verified |

## Detail

### OD-01 — `navCents ?? 0` fabricates a NAV delta when one side is undefined (High; Source-verified)

**Evidence:**

- `src/farmbench/engine/observe.ts:2710-2715` — the equality branch emits `navCents: (current.finance.navCents ?? 0) - (previous.finance.navCents ?? 0)`.
- `Observation.finance.navCents` is optional (`observe.ts:1789`), and `observationDelta` is exported through `src/farmbench/public/engine-core.ts:113`, so hand-built observations can reach it.
- Runtime-probed: `observationDelta({finance.navCents:500}, {finance: {no navCents}})` returns `financeDelta.navCents === -500` — a movement that never happened.

**Impact:**

- An agent or downstream score consumer can act on an invented NAV move.
- The live `get_observation` path is currently safe because `buildObservation` always sets `navCents` (`observe.ts:2465-2467`) and `applyObservability` leaves `finance` untouched (`runner/observability.ts:185-272`).

**Fix:**

- Make `navCents` required in `Observation.finance`, or emit a delta only when both sides are numbers; never coerce `undefined` to zero for a currency delta.
- Add a unit test asserting no `navCents` key when either side is absent.

### OD-02 — Bounded delta loses its nested critical alerts/deadlines (High; Source-verified)

**Evidence:**

- `src/farmbench/runner/dispatcher.ts:881-887` — `observationWithSessionContext(..., observationModeFromArgs(args))` is followed by `boundToolResultData(projected)`.
- `src/farmbench/runner/dispatcher-transcript.ts:166-203` — `decisionCriticalPreview` only reads top-level `deadlines`, `alerts`, `cashFlow`, `herdCare`.
- `src/farmbench/engine/observe.ts:2234-2243, 2717-2734` — a delta puts alerts/deadlines under `changes`, so a >512 KiB delta returns no critical slice.

**Impact:**

- A large delta can drop the only approaching deadline or wake-worthy alert from the agent-visible payload, with only an opaque digest as notice.
- The full-view path is protected; the delta path is not.

**Fix:**

- Teach `decisionCriticalPreview` to read `changes.alerts.added/changed` and `changes.deadlines.added/changed`, or compute the critical slice before delta conversion and attach it to the envelope.

### OD-03 — Notice count is full while `changes.notices` is capped at 100 (Medium; Source-verified)

**Evidence:**

- `src/farmbench/engine/observe.ts:2449-2451` — `noticeCount: state.notices.length` (full count), `notices` from the bounded slice, plus `noticesDropped`.
- `src/farmbench/engine/observe-views.ts:2964-2989` — actionable-first `slice(-MAX_OBSERVED_NOTICES)`; `MAX_OBSERVED_NOTICES = 100` (`observe-views.ts:17`).
- `src/farmbench/engine/observe-alerts.ts:1541-1570` — `optionalChanges` diffs only the capped arrays.

**Impact:**

- `noticeCountDelta` can change with no `changes.notices` entry (real notices hidden by the cap), and `changes.notices` can contain adds whose count delta is offset by drops.
- `noticesDropped` is disclosed on the full view but is absent from `ObservationDelta`.

**Fix:**

- Carry `noticeCount`/`noticesDropped` in `ObservationDelta`, and emit a `noticesDroppedDelta` so count changes are attributable.

### OD-04 — Stale claim: `observationDelta` does have a live caller (Medium; Source-verified (claim corrected))

**Evidence:**

- Prompt section 4 asserted "no live caller in `src/` — only `tests/unit/tools/leakage.test.ts`".
- Live chain: `src/farmbench/tools/registry/observe.ts:301-324` registers `get_observation` (phase `*`, `get_` ⇒ read-only); `src/farmbench/runner/dispatcher.ts:881-886` passes `observationModeFromArgs(args)` to `observationWithSessionContext`; `src/farmbench/runner/dispatcher-transcript.ts:63-95` calls `observationDelta(previous, projected)` at line 94 when mode is delta.

**Impact:**

- An audit that treats the helper as dead would misclassify the whole lens.
- Delta mode is opt-in via the `mode` argument; default calls still return the full view.

**Fix:**

- Correct the audit premise and document `mode: "delta"` in the `get_observation` tool description so agents can discover it.

### OD-05 — `ObservationDelta` does not reconcile the full `Observation` contract (Low; Source-verified)

**Evidence:**

- `src/farmbench/engine/observe.ts:2219-2244` — delta carries counts, finance and eight `changes` sets only.
- Fields such as `capacity`, `cashFlow`, `pendingInputs`, `opportunities`, `readiness`, `noticesDropped` and `observability` have no delta counterpart.

**Impact:**

- A delta-mode agent can miss a newly critical payable wall or capacity change until it requests a full view.

**Fix:**

- Either add deltas for decision-critical scalar slices or require the agent to refresh a full observation when `changes` is non-empty and the day has not advanced.

### OD-06 — `recordChanges` uses `JSON.stringify` equality (key-order sensitive) (Low; Source-verified)

**Evidence:**

- `src/farmbench/engine/observe-alerts.ts:1553-1565` — `JSON.stringify(oldRecord) !== JSON.stringify(record)` decides `changed`.
- Current builders emit stable key order (canonical hash order contract, `lat.md/design-decisions.md#Hash order`), but an external `Observation` producer could trigger phantom changes.

**Impact:**

- False `changed` entries would look like real state mutation to a delta consumer.

**Fix:**

- Use `canonicalHash` for record comparison, consistent with the rest of the hash-order contract.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
