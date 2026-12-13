# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F46-2 (Medium) — Prompt notice cap is newest-first, not severity/actionable

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/providers/prompt.ts` notice trim (`:694-700`); contrast `src/farmbench/engine/observe-views.ts` notice cap (`:4542-4573`).
- **Why:** `value.notices.slice(-25)` keeps the newest 25 by id order and ignores enabling tools and severity. The actionable-first policy exists only at the 100-notice observation cap, and the observation is id-sorted before the prompt slice, so a newer passive notice can evict an older actionable one at the prompt boundary. `lat.md/providers.md:59` promises "the notice cap retains actionable notices first", while `:61` documents the weaker newest-25 prompt behavior; the two boundaries disagree.
- **Exact fix:** before slicing, partition notices by `enablingTool !== undefined` (and pond-priority ids as `observe-views.ts` does): keep actionable first up to 25, then fill from the newest passive notices, preserving id order within each group.
- **Positive regression scenario:** 30 notices where the only actionable notice is the oldest; assert it survives the 25-cap and its enabling tool stays in the 200-name slice.
- **Negative regression scenario:** 10 notices (below cap) must render byte-identically to the current slice.

## F46-3 (Low) — Doc links a non-exported constant

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/providers/prompt.ts:210-212` (`MAX_PROMPT_TOOL_NAMES` is module-local) versus `lat.md/providers.md:61`, which links `[[...prompt.ts#MAX_PROMPT_TOOL_NAMES]]`.
- **Why:** a source-symbol link to a non-exported const may not resolve, and a reader cannot import the documented authority.
- **Exact fix:** `export const MAX_PROMPT_TOOL_NAMES = 200;` (no behaviour change) or point the doc at `visibleToolNames`.
- **Positive regression scenario:** the doc link resolves to an exported symbol.
- **Negative regression scenario:** the cap value stays 200.

## F46-4 (Low) — Prompt cites a doc file that does not exist

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** prompt section 1 cites `lat.md/remediation-state.md#Agent observability`; the live section is `lat.md/providers.md#Agent observability` (`providers.md:53-63`).
- **Why:** a glob of `lat.md/*.md` lists no `remediation-state.md`, so an auditor following the prompt finds nothing.
- **Exact fix:** update the prompt reference (operator-owned) or restore the section; this audit does not edit `lat.md`.
- **Positive regression scenario:** the reference resolves in `lat locate`.
- **Negative regression scenario:** none.

## F46-5 (Low) — Prompt names the wrong owner for `availableToolsForState`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** prompt section 4 cites `src/farmbench/runner/dispatcher.ts#availableToolsForState`; the symbol is at `src/farmbench/tools/registry.ts:955`. `dispatcher.ts` imports it (`:64`) and calls it (`:525`).
- **Why:** stale reference; an auditor would search the wrong file.
- **Exact fix:** correct the prompt/design reference to `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Positive regression scenario:** the cited path contains the symbol.
- **Negative regression scenario:** none.

## F46-6 (Low) — Dropped deadline alerts are listed without a total

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/providers/prompt.ts:66-119` (`PromptWindow`), `:730-742` (dropped id slices).
- **Why:** `droppedDeadlineAlertIds` is capped at `MAX_DROPPED_DEADLINE_ALERT_IDS = 8` and there is no `deadlineAlertsDropped` count (unlike `criticalAlertsDropped`), so if more than 8 deadline-bearing alerts are dropped the record silently omits the rest.
- **Exact fix:** add `deadlineAlertsDropped: number` to `PromptWindow` and populate it from the same `droppedDeadline` filter, keeping the 8-id list as a sample.
- **Positive regression scenario:** dropping 12 deadline alerts must report the count 12 and list 8 ids.
- **Negative regression scenario:** dropping none must leave the fields absent or zero.

## Notes on prior findings

The earlier "`critical` ranks below `low`" finding no longer reproduces: `ALERT_SEVERITY_PRIORITY` now maps `critical: 0, high: 1, medium: 2, low: 3` with fallback 4 (`src/farmbench/engine/observe-alerts.ts:4066-4075`).

## Summary

Counts: Critical 0 · High 0 · Medium 1 · Low 4. All findings source-verified; none runtime-probed.
