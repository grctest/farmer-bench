# Findings and fixes

Ranked by severity. Every finding is source-verified unless noted.

## F46-1 (High) — `critical` alerts rank below `low`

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
