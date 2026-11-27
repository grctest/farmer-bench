# Findings and fixes — Prompt-budget truncation

Lens: final prompt-window trimming preserves decision-critical alerts, deadlines and enabling tools, and reports what was cut.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| PB-01 | High | `trimmedSections` is produced but not persisted in `transcript.json` | Source-verified |
| PB-02 | Medium | Empty/failed model listing can silently shrink the window without `contextDegraded` | Source-verified |
| PB-03 | Medium | Floor truncation keeps only five deadlines and can cut the `Available tools:` line | Source-verified |
| PB-04 | Low | Stale claim: deadlines and enabling tools are protected slices | Source-verified (claim corrected) |
| PB-05 | Low | Alert trim counts dropped critical alerts but not their ids | Source-verified |

## Detail

### PB-01 — `trimmedSections` is produced but not persisted in `transcript.json` (High; Source-verified)

**Evidence:**

- `src/farmbench/providers/prompt.ts:472, 619-626, 648-661` — `buildDayPrompt` builds and returns `window.trimmedSections`.
- `src/farmbench/providers/session.ts:512-535, 550-572` — `runProviderDay` consumes `window` only for `window.overflow`; the `TranscriptEntry` type (`session.ts:63-104`) has `promptChars`, `contextSource`, `contextTokens` but no `trimmedSections`.
- `src/farmbench/providers/session.ts:1087-1090` — `comparePromptWindows` compares recorded transcript entries, so cut evidence is unavailable there.

**Impact:**

- A report/timeline consumer cannot prove which sections were cut on a busy day, even though the builder knows.

**Fix:**

- Add `trimmedSections?: readonly string[]` to `TranscriptEntry` and copy `window.trimmedSections` into every recorded entry, including the overflow entry.

### PB-02 — Empty/failed model listing can silently shrink the window without `contextDegraded` (Medium; Source-verified)

**Evidence:**

- `src/farmbench/providers/session.ts:241-293` — `discoverObservationChars` returns `source:"fallback:list-error", degraded:true` only when `listModels()` throws.
- An empty array or a model not found falls through to `source:"default", degraded:false` at lines 287-292.
- `MAX_TOOL_RESULT_BYTES` is unrelated; usable floor is `MIN_USABLE_PROMPT_CHARS = 4000` (`session.ts:227, 346-350`).

**Impact:**

- A listing that degrades to zero models is indistinguishable from an explicitly configured 12k window, so a report can mistake a fallback for a discovered budget.

**Fix:**

- Mark `degraded:true` when the listing is empty or lacks the requested model, and expose the reason through `contextSource`/`contextError`.

### PB-03 — Floor truncation keeps only five deadlines and can cut the `Available tools:` line (Medium; Source-verified)

**Evidence:**

- `src/farmbench/providers/prompt.ts:303-334` — `truncatePromptToFloor` retains `deadlines.slice(0,5)` and `criticalAlerts.slice(0,8)`; the rest of the prompt is `head = prompt.slice(0, budget - needed)`.
- `prompt.ts:447` — `Available tools:` is rendered inline before trimming; a head cut can truncate that line mid-list.
- `MAX_PROMPT_TOOL_NAMES = 200`, `MAX_PROMPT_ALERTS = 25` (`prompt.ts:175, 178`).

**Impact:**

- A sixth approaching deadline or its enabling tool is lost at the hard floor; a truncated tool list hides the callable surface.

**Fix:**

- Render the critical tool line after the head cut, and widen the deadline slice to all deadlines within `NEAR_TERM_DEADLINE_DAYS` or at least the nearest eight.

### PB-04 — Stale claim: deadlines and enabling tools are protected slices (Low; Source-verified (claim corrected))

**Evidence:**

- Prompt section 4 suspected deadlines are not a protected slice. Source contradicts it:
- `src/farmbench/providers/prompt.ts:253-295` — `visibleToolNames` pushes enabling tools from severity-ranked alerts, deadlines and notices **before** expansion/tail names, then caps at 200.
- `prompt.ts:479-617` — no `deadlines` trim step exists; `truncatePromptToFloor` re-emits deadlines with enablingTool.

**Impact:**

- The suspected "only deadline dropped on a busy day" seam does not exist in the live prompt builder; the real gaps are PB-01 and PB-03.

**Fix:**

- Correct the audit premise; keep the curation order covered by a regression test.

### PB-05 — Alert trim counts dropped critical alerts but not their ids (Low; Source-verified)

**Evidence:**

- `src/farmbench/providers/prompt.ts:487-496` — the `alerts` trim step increments `criticalAlertsDropped` but keeps only a count in `window` (`prompt.ts:656`).

**Impact:**

- A report cannot tell which critical alert was lost, only how many.

**Fix:**

- Include dropped critical alert ids (bounded) in `window` and in the transcript entry from PB-01.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
