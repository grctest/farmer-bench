# Findings and fixes

Ranked by severity. Every finding is source-verified unless noted.

## F46-1 (High -> Low) — `critical` alerts rank below `low`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#alertPriority`
  (lines 3518-3523), consumed by `src/farmbench/engine/observe.ts:3516-3519`,
  `src/farmbench/providers/prompt.ts#selectPromptAlerts` (280-283) and
  `src/farmbench/providers/prompt.ts#visibleToolNames` (339-343).
- **Why:** `alertPriority` returns `0` for `high`, `1` for `medium`, `2` for
  `low`, and `3` for everything else. `critical` is not handled, so it sorts
  after `low`. Zone-stress and pen-health alerts really do use
  `severity: 'critical'` (`src/farmbench/engine/zone-observability.ts:686,701`).
  Under the 25-alert trim the critical alert is therefore dropped first, and its
  enabling tool is queued last in the 200-name slice. This contradicts
  `lat.md/providers.md:61` ("highest-severity alerts" survive).
- **Exact fix:** in `alertPriority`, handle `critical` before `high`:
  ```ts
  if (alert.severity === 'critical') return 0;
  if (alert.severity === 'high') return 1;
  if (alert.severity === 'medium') return 2;
  if (alert.severity === 'low') return 3;
  return 4;
  ```
  (Any monotonic renumbering is fine; the invariant is
  `critical < high < medium < low`.)
- **Positive regression:** build an observation with one `critical` alert whose
  enabling tool is `X`, plus 30 `low` alerts. Assert the critical alert is in
  the first 25 and `X` is within the first 200 visible tool names.
- **Negative regression:** with no critical alerts, ordering of equal-severity
  alerts stays id-stable (`byId`) and unchanged.
- **Re-verified (enhancement pass):** `alertPriority` still returns `3` for
  every unhandled severity (including `undefined`) at
  `src/farmbench/engine/observe-alerts.ts:3518-3523`, and the same comparator is
  still consumed at `observe.ts:3516-3519`, `prompt.ts:282` and
  `prompt.ts:341` (also by the per-domain cap `capAlertsByPriority`,
  `observe-alerts.ts:3483-3493`) (source-verified).
- **Correction (re-graded High -> Low):** the claim that zone-stress and
  pen-health alerts carry `severity: 'critical'` into this ranking does not hold
  for the current tree. `AlertObservation.severity` is
  `EventState['severity']`, i.e. `'low' | 'medium' | 'high'`
  (`src/farmbench/engine/state/record-state.ts:136`), and `zoneBriefingAlerts`
  maps `ZoneAlert` `critical` to `high` before alerts enter the observation
  (`src/farmbench/engine/realism/zone-observation.ts:41-51`). The
  `severity: 'critical'` hits at `zone-observability.ts:686,701` belong to the
  distinct `ZoneAlert` type (`zone-observability.ts:481`), not to
  `AlertObservation`. No current producer emits `critical` into
  `alertPriority`, so the "critical is dropped first" impact is latent rather
  than reachable; the ranking gap is kept as a Low-severity robustness defect
  for a future producer. The proposed fix remains valid as defensive hardening.

## F46-2 (Medium) — prompt notice cap is newest-first, not severity/actionable

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/providers/prompt.ts#buildDayPrompt` trim step
  `notices` (lines 688-695).
- **Why:** `value.notices.slice(-25)` keeps the newest 25 by array order
  (id-sorted), ignoring enabling tools and severity. The actionable-first policy
  exists only at the 100-notice observation cap
  (`src/farmbench/engine/observe-views.ts:3508-3542`). A newer passive notice can
  evict an older actionable one at the prompt boundary, contradicting
  `lat.md/providers.md:59`.
- **Exact fix:** before slicing, partition notices by `enablingTool !== undefined`
  (and pond/priority ids as `observe-views.ts` does), keep actionable first up
  to 25, then fill from the newest passive notices; preserve id order within each
  group.
- **Positive regression:** 30 notices where the only actionable notice is the
  oldest; assert it survives the 25-cap.
- **Negative regression:** 10 notices (below cap) render byte-identically to the
  current slice.
- **Re-verified (enhancement pass):** the trim is still `value.notices.slice(-25)`
  (`src/farmbench/providers/prompt.ts:688-695`), the observation notices are
  id-sorted before it (`observe-views.ts:3541`), and the 100-cap is still
  actionable-first with a pond priority slice (`observe-views.ts:3508-3541`)
  (source-verified).

## F46-3 (Low) — doc links a non-exported constant

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/providers/prompt.ts:210` (`MAX_PROMPT_TOOL_NAMES`
  is module-local) vs `lat.md/providers.md:61` which links
  `[[...prompt.ts#MAX_PROMPT_TOOL_NAMES]]`.
- **Why:** a source-symbol link to a non-exported const may not resolve in `lat
  check`, and a reader cannot import the documented authority.
- **Exact fix:** `export const MAX_PROMPT_TOOL_NAMES = 200;` (no behavior change)
  or change the doc to reference `visibleToolNames` instead.
- **Positive regression:** `lat check` resolves the link.
- **Negative regression:** none; the constant value is unchanged.
- **Re-verified (enhancement pass):** `MAX_PROMPT_TOOL_NAMES = 200` is still
  module-local (`const`, not exported) at `prompt.ts:210`, and
  `lat.md/providers.md:61` still links it (source-verified).

## F46-4 (Low) — stale doc reference `lat.md/remediation-state.md`

- **Evidence class:** source-verified (file absent; `lat.md` glob lists no
  `remediation-state.md` anywhere).
- **File/symbol:** prompt section 1 cites
  `lat.md/remediation-state.md#Agent observability`.
- **Why:** the cited file does not exist; the live content is
  `lat.md/providers.md#Agent observability`.
- **Exact fix:** update the prompt reference (operator-owned) or restore/redirect
  the section; do not edit `lat.md` from this audit per the brief.
- **Positive regression:** the reference resolves via `lat locate`.
- **Negative regression:** none.
- **Re-verified (enhancement pass):** a glob of `lat.md/*.md` still lists no
  `remediation-state.md`; `lat.md/providers.md#Agent observability` exists at
  `providers.md:53` (source-verified).

## F46-5 (Low) — prompt names the wrong owner for `availableToolsForState`

- **Evidence class:** source-verified.
- **File/symbol:** prompt section 4 cites
  `src/farmbench/runner/dispatcher.ts#availableToolsForState`; the symbol is at
  `src/farmbench/tools/registry.ts:747`. `dispatcher.ts` owns `availableTools`
  (`:1612`).
- **Why:** stale reference; an auditor following the prompt would search the
  wrong file.
- **Exact fix:** correct the prompt/design reference to
  `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Positive regression:** `lat check` resolves the link.
- **Negative regression:** none.
- **Re-verified (enhancement pass, line corrected):**
  `availableToolsForState` is now at `src/farmbench/tools/registry.ts:919`
  (not `:747`), and `availableTools` is still exported from
  `src/farmbench/runner/dispatcher.ts:1612` (source-verified).

## F46-6 (Low) — floor truncation is opt-in at the `buildDayPrompt` API

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/providers/prompt.ts:869-892`.
- **Why:** `truncatePromptToFloor` runs only when `options.minPromptChars` is set
  and `> 0`. The provider session always passes the 4,000 floor
  (`session.ts:570-590`), but any other caller using the documented 12,000
  default gets `overflow: true` with an oversized prompt instead of the floor cut.
- **Exact fix:** default `minPromptChars` to the usable floor inside
  `buildDayPrompt` (or document that the floor is the caller's responsibility).
- **Positive regression:** calling `buildDayPrompt` with an oversized observation
  and no options still returns a floored, marker-bearing prompt.
- **Negative regression:** a prompt that already fits is untouched.
- **Re-verified (enhancement pass):** the floor cut is still guarded by
  `options.minPromptChars !== undefined && options.minPromptChars > 0`
  (`prompt.ts:870-892`); the provider session passes `minPromptChars: floorChars`
  (`session.ts:596`) and is the only `buildDayPrompt` caller in `src`
  (`session.ts:576`) (source-verified).

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| F46-1 | High | Corrected (High -> Low; impact latent, no `critical` `AlertObservation` exists) |
| F46-2 | Medium | Confirmed |
| F46-3 | Low | Confirmed |
| F46-4 | Low | Confirmed |
| F46-5 | Low | Corrected (current symbol location is `tools/registry.ts:919`, was `:747`) |
| F46-6 | Low | Confirmed |

Counts: confirmed 4, corrected 2, invalidated 0, new 0.

Proposed fixes: all six remain valid as written; F46-1's fix is now defensive
hardening rather than a reachable-impact fix.
