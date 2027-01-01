# The prompt-budget-truncation farmer — audit report

Narrow systems-lens audit of FarmBench: **does final prompt-window trimming
preserve decision-critical alerts, deadlines and enabling tools, end-to-end
through the public tool surface and the 365-day season?**

- Prompt: `prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md`
- Tree audited: current checkout, re-derived 2026-12-29
- Method: `lat.md` design docs + current `src/` trace + fixed-seed `--seed 1`
  `ScriptedProvider` / `MockProvider` probes + clock-injected seed-1 late-season
  states + the committed seed-1 reference artifact
- No live model provider was called; no full 365-day live dispatcher year was
  run (see [verification.md](verification.md)).

## Verdict

**Resolved — all findings F1–F10 are implemented and verified (post-fix
update 2026-12-31).** The original audit verdict was **Partial**. This README
keeps the original audit evidence below intact; every finding now ends in
"Implemented and verified" in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

Original audit verdict (2026-12-29): **Partial — trimming is live and
observable, but it is not lossless for decision-critical content on a
realistic window.**

What works:

- `get_observation` and the enabling tools (`activate_work_order`,
  `repair_machine`, `get_upcoming_obligations`, `file_report`,
  `enroll_insurance`, `manage_livestock`) are registered, provider-visible and
  dispatcher-reachable on a seed-1 run (`probe-01`).
- `discoverObservationChars` prefers an explicit budget, then the adapter's
  listed `contextTokens * 4`, then a 12,000-char fallback that is correctly
  flagged `degraded` (`fallback:empty-list`, `fallback:invalid-context`,
  `fallback:list-error`) (`probe-02`).
- `buildDayPrompt` renders alerts, deadlines and the text `Available tools:`
  line before any trimming; the untrimmed prompt contains every alert and
  deadline id (`probe-03`).
- The trim ladder runs in the documented order and reports each applied step
  in `window.trimmedSections` (`probe-04`: `notices → alerts → infrastructure →
  externalities → tool-transcript → opportunities → weather → reputation →
  yesterday`).
- On a day whose deadline list fits the floor's slice (day 1, 7 deadlines), the
  approaching deadline and its enabling tool survive the final prompt text and
  the tool line; a scripted day acts on `repair_machine` and the repair settles
  (`probe-05`, `probe-07`).
- Enabling-tool survival in the text line is strong because `visibleToolNames`
  is built from the untrimmed ranked observation; `repair_machine`,
  `activate_work_order`, `pay_estimated_tax` etc. stay in the 200-name slice
  even when the alert/notice that named them was trimmed (`probe-06`).

What was broken or missing for an agent at audit time (all now fixed and
covered by regression tests matching F1–F10):

- **The discovered window is unusable with a real model listing.** The native
  tool schema payload is 1,816,083 chars (520 tools), which exceeds every
  realistic model context (even 128k tokens = 512,000 chars). `maxPromptChars`
  computes to 0 and the prompt collapses to the 4,000-char floor every round
  (`probe-06`).
- **The deadline floor drops every upcoming deadline once ≥ 8 overdue rows
  exist** (from roughly day 100 on seed 1). Overdue days are clamped to -7 and
  sort first, so `truncatePromptToFloor`'s `deadlines.slice(0, 8)` retains only
  overdue rows and drops the lone approaching deadline (`probe-05`, day 260).
- **The notice trim step keeps the last 25 by id**, undoing the engine's
  actionable-first notice selection: 50 actionable low-id notices + 50 passive
  high-id notices become 25 passive notices (`probe-04`), and the floor cut then
  removes notices altogether.
- **The final floor cut is not named in `window.trimmedSections`** — only
  `truncated: true` is recorded — and `window.overflow` is false after a
  successful floor cut, so the window record under-reports how much was cut
  (`probe-04`, `probe-05`, `probe-07`).
- **`transcript.json` is read by `report`/`timeline` but never written** by the
  engine or CLI; `timeline` silently falls back to the persisted store
  transcript (`probe-07`, source-verified).
- **Oversized tool results can lose critical details**: `boundToolResultData`'s
  `criticalPreviewText` degrades a large critical slice to `"N item(s)"`
  counts, dropping alert/deadline ids, and the raw preview tail is a char-slice
  of JSON (`probe-08`).
- **`MockProvider` cannot drive a day loop** — its non-JSON text ends the day as
  `agent_failure` / `no_action_response` (`probe-10`).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact file/symbol fixes.

## Evidence classes

| Class | Where used |
|---|---|
| `source-verified` | docs + provider/runner call chains with file/symbol/line references |
| `runtime-probed-seed1` | dispatcher/runtime probe on a fresh `--seed 1` run (`probe-01`, `02`, `03`, `04`, `06`, `08`, `09`, `10`) |
| `time-injected-seed1-state` | seed-1 state with an injected clock `day` 260 (documented in [verification.md](verification.md)) (`probe-04`, `05`, `06`, `07`) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` seed-1 attempt for year-scale context |

## Report contents

- [01-tool-exposure.md](01-tool-exposure.md) — are the observe and enabling tools registered, routed and callable?
- [02-window-discovery.md](02-window-discovery.md) — how is the budget chosen; degraded 12k fallback behaviour
- [03-prompt-assembly.md](03-prompt-assembly.md) — alerts, deadlines and `Available tools:` rendered before trimming
- [04-overflow-detection.md](04-overflow-detection.md) — the busy late-season day where the prompt exceeds its window
- [05-trim-steps.md](05-trim-steps.md) — the ordered trim ladder and what each cut does
- [06-deadline-survival.md](06-deadline-survival.md) — does the approaching deadline survive the final prompt text
- [07-enabling-tool-survival.md](07-enabling-tool-survival.md) — does the deadline's enabling tool survive the text tool line
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — transcript evidence and state settlement
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [verification.md](verification.md) — probes, artifacts, source anchors and the 365-day limitation

## Probe inventory

All probe scripts and captured outputs live under
`prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/`
(`*.seed1.ts` / `*.seed1.out` / `*.seed1.err`) plus
`probe-07-transcript.seed1.json`. Every probe pins `seed = '1'`. No live model
provider was called.

