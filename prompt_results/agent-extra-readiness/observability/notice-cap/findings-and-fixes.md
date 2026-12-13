# Findings and fixes

Severity counts: **1 High, 2 Medium, 4 Low** (7 findings). All findings are
source-verified; no dispatcher probe was run in this batch (`verification.md`).

## High

### N-01 - Prompt re-trims the notice list to the last 25 id-sorted entries

- **Evidence:** `src/farmbench/providers/prompt.ts#buildDayPrompt`, first trim
  step at lines 693-700: `notices.slice(-25)`; applied by the trim loop at
  866-873 when the prompt exceeds its budget.
- **Caller chain:** provider session (`providers/session.ts:616`) ->
  `buildDayPrompt` -> `cachedObservation` (`engine/observe.ts:741`) ->
  `engine/observe-views.ts#buildObservationTail` (cap at 4526-4576) -> prompt
  trim.
- **Impact:** the engine's actionable-first, pond-protected selection is
  discarded and replaced by a lexicographic tail. Lowercase synthetic ids
  (`machine:cold-exposure-comparator:...`, `engine/machinery.ts:1760`) outrank
  every uppercase `NOTICE-*` id, so in a cold snap real notices are dropped
  first. `noticesDropped` and `actionableNotices` are not recomputed, and the
  prompt carries no trim marker, so the reported drop count is stale relative
  to what the agent sees. No test covers this trim.
- **Fix:** do not re-slice notices at the prompt layer. If the budget forces
  it, keep the engine's actionable-first ordering and priority set (or sort by
  `enablingTool` presence then recency before slicing), recompute
  `noticesDropped`, and record the second-stage drop in the prompt window and
  in a prompt-visible marker.

## Medium

### N-02 - Priority protection is pond-only and unbounded

- **Evidence:** `engine/observe-views.ts:4552-4564` builds `priorityIds` only
  from `POND_` codes / `manage_fish_pond` / `harvest_fish_pond`; `keptPriority`
  is kept in full; `keptActionable = [...keptOther, ...keptPriority].slice(-100)`
  (4568-4570).
- **Impact:** if pond notices reach 100, every other actionable notice
  (withdrawal, disease, cash flow) is dropped. No severity field arbitrates.
- **Fix:** give notices a severity (or derive one from the enabling tool's
  criticality), protect a bounded number per class, and share the cap
  proportionally; add a test with >100 pond notices plus one withdrawal notice.

### N-03 - Notices carry no severity or critical flag

- **Evidence:** `state/record-state.ts:33-43` (`NoticeState`);
  `engine/observe.ts:1731-1743` (`NoticeObservation`). Prioritisation is a
  code-prefix heuristic only (`observe-views.ts:4552-4560`).
- **Impact:** the cap and the prompt trim cannot distinguish a biosecurity
  notice from a routine one; the agent cannot triage the 100-item list.
- **Fix:** add a `severity`/`critical` field at emission (or a code->severity
  table next to `noticeEnablingTool`) and include it in `NoticeObservation`;
  use it for cap priority and prompt ranking.

## Low

### N-04 - No de-duplication after merging synthetic notices

- **Evidence:** `observe-views.ts:4526-4541` concatenates mapped
  `state.notices` and `coldExposureNotices` without an id set; the uniqueness
  invariant only covers persisted ids (`state/invariants.ts:1299-1302`).
- **Fix:** merge through a `Map<id, notice>` (persisted wins, or comparator
  wins deterministically) before counting.

### N-05 - `actionableNotices` is a pre-cap count

- **Evidence:** `observe-views.ts:4542-4550,5144`.
- **Fix:** report both `actionableTotal` and `actionableVisible`, or compute
  the count after the cap.

### N-06 - Prompt notice trim is silent to the agent

- **Evidence:** `providers/prompt.ts:866-873,935` (only `trimmedSections`
  telemetry; no marker inside the prompt).
- **Fix:** append a bounded `[... N notices omitted by prompt budget]` marker
  or add it to the observation's `noticesDropped`.

### N-07 - Fragile slice arithmetic when the priority set exceeds the cap

- **Evidence:** `observe-views.ts:4565-4570` -
  `.slice(-(100 - keptPriority.length))` becomes `.slice(positive)` when the
  priority set is larger than 100; correctness relies on the final
  `.slice(-100)`.
- **Fix:** clamp the non-priority budget with `Math.max(0, MAX - priority)` and
  pin the >100-priority case with a unit test.

## Verified negatives (suspicions that did not reproduce)

- `noticeCount` does **not** understate: it is `allNotices.length`
  (`observe-views.ts:5142`) and the drop count matches it before the prompt
  trim (`4576`).
- The cap **is** exactly 100 (`observe-views.ts:31`) and the view **is**
  id-sorted (`4572-4575`).
- The selection is not literally "the last 100 sorted by id": it is a
  last-N-in-append-order actionable-first selection that is then sorted by id.
  The doc's "actionable-first slice" wording is accurate; the prompt's
  "last 100 sorted by id" shorthand is not.
