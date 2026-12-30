# Verification

Audit run 2026-12-29 against the current `src/` and `lat.md/` tree. No live
model provider was called. Probes pin `seed = '1'`.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | file/symbol/line resolved in the current tree, with its live-caller chain |
| `runtime-probed-seed1` | dispatcher/runner call on a fresh `--seed 1` run |
| `time-injected-seed1-state` | seed-1 run state with the clock `day`/`ticks` injected (no full-year simulation) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` |

## Probes

All under
`prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/`:

| Probe | What it exercises | Result |
|---|---|---|
| `probe-01-tool-exposure.seed1.ts` | registry, provider visibility and dispatcher for `get_observation` + enabling tools | all registered/visible/available; `get_observation` OK (18 alerts, 7 deadlines); 520 tools |
| `probe-02-window-discovery.seed1.ts` | `discoverObservationChars` decision table + a full run | fallback 12k degraded; model-derived 131,072; explicit 20,000 |
| `probe-03-prompt-assembly.seed1.ts` | untrimmed vs 12k window prompt; alert/deadline presence | untrimmed 103,496 chars (all ids present); 12k window 78,242 chars, `overflow: true` |
| `probe-04-busy-day-trims.seed1.ts` | injected day 260, 50 actionable + 50 passive notices, 40 proposed orders | `notices`/`alerts` trimmed; all notices lost; `truncated: true`, `overflow: false` |
| `probe-05-deadline-survival.seed1.ts` | day 1 vs day 260 deadline retention | day 1 all 7 retained; day 260 upcoming `tax:estimated:0:270` dropped, only 8 overdue retained |
| `probe-06-enabling-tool-survival.seed1.ts` | paused `machine breakdown` alert; model-derived window | `repair_machine` + `activate_work_order` in tool line; `toolSchemaChars 1,816,083` → `maxPromptChars 0` → 3,999 chars |
| `probe-07-evidence-and-settlement.seed1.ts` | busy day scripted run acting on `repair_machine`; transcript artifact | 4 turns, tool call recorded, machine `outOfService: true`; artifact in `probe-07-transcript.seed1.json` |
| `probe-08-bound-tool-result.seed1.ts` | `boundToolResultData` over 512 KiB, small/large critical | critical retained small; large slice summarized to `"N item(s)"` |
| `probe-09-transcript-cap.seed1.ts` | 5,001 transcript entries | length 5,000; earliest `repair_machine` evidence spliced away |
| `probe-10-mock-crosscheck.seed1.ts` | `MockProvider` day loop | `agent_failure`, `no_action_response`, invalid-JSON response |

Each `.seed1.ts` has a matching `.seed1.out` and `.seed1.err` (all `.err` are
empty). `probe-07-transcript.seed1.json` is the captured per-run transcript
artifact in `TranscriptTimelineEntry[]` shape.

## Source anchors and live callers

| Symbol | File:line | Live caller chain |
|---|---|---|
| `discoverObservationChars` | `src/farmbench/providers/session.ts:345` | `runProviderDay` (session.ts:609) ← season/attempt loop (`season/attempt.ts:590`) |
| `MIN_USABLE_PROMPT_CHARS` | `src/farmbench/providers/session.ts:328` | `runProviderDay` floor (`session.ts:619`) |
| `buildDayPrompt` | `src/farmbench/providers/prompt.ts:511` | `runProviderDay` (`session.ts:792`) |
| `truncatePromptToFloor` | `src/farmbench/providers/prompt.ts:392` | `buildDayPrompt` (`prompt.ts:913`) |
| `visibleToolNames` | `src/farmbench/providers/prompt.ts:335` | `buildDayPrompt` render (`prompt.ts:660`) |
| `selectPromptAlerts` | `src/farmbench/providers/prompt.ts:296` | `buildDayPrompt` (`prompt.ts:576`) |
| `MAX_PROMPT_TOOL_NAMES` | `src/farmbench/providers/prompt.ts:223` | `buildDayPrompt` `maxNames` (`prompt.ts:659`) |
| `promptWindowEvidence` | `src/farmbench/providers/session.ts:533` | `runProviderDay` turn evidence (`session.ts:827`) |
| `boundToolResultData` | `src/farmbench/runner/dispatcher-transcript.ts:548` | `invokeTool` (`dispatcher.ts:1092`); `conversation.ts:136` |
| `decisionCriticalPreview` | `src/farmbench/runner/dispatcher-transcript.ts:458` | `boundToolResultData` (`dispatcher-transcript.ts:564`) |
| `MAX_TRANSCRIPT_ENTRIES` | `src/farmbench/runner/limits.ts:17` | `recordTranscriptEntry` (`dispatcher-transcript.ts:381`); `commitSessionPhase` (`session-commit.ts:102`) |
| `ScriptedProvider` | `src/farmbench/providers/scripted.ts:52` | probes + `providers/cli.ts:127`; unit tests |
| `MockProvider` | `src/farmbench/providers/mock.ts:14` | probes + `providers/cli.ts:66`; unit tests |
| `promptBudgetView` | `src/_elysia/app/src/prompt-budget.ts:158` | `/api/runs/:runRef/transcript` (`routes/runs.ts:1009`) |

Zero-caller symbols named by the docs: none. Every helper cited in
`lat.md/providers.md#Agent observability` traces to a live caller. The only
"published but never consumed" fields are the `PromptWindow` evidence fields
listed in F7.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/providers.md#Session loop` | yes |
| `lat.md/providers.md#Fidelity and perturbation` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/providers.md#Agent observability` | yes |
| `lat.md/providers.md#Prompt module` | yes |

Design-doc claims checked against the implementation:

- `MAX_PROMPT_TOOL_NAMES = 200` and actionable-first ordering: confirmed.
- Notice caps: engine `MAX_OBSERVED_NOTICES = 100` actionable-first,
  prompt-side last 25 by id — confirmed; doc wording "newest 25" is inaccurate
  (F3).
- `truncatePromptToFloor` keeps ≤ 8 critical alerts and 8 deadlines — confirmed;
  the 8 deadlines are positional (F2).
- `MIN_USABLE_PROMPT_CHARS = 4,000` — confirmed.
- `contextDegraded` on a fallback — confirmed.

## 365-day limitation

A live 365-day dispatcher year is impractical in this environment (~10 s+ per
simulated day). Per the task note, this audit used:

1. Fixed-seed `--seed 1` probes on fresh runs and clock-injected late-season
   days (day 260, plus a day 1/100/200/240/250/260/280/300/330 deadline-horizon
   sweep), and
2. the committed seed-1 reference artifact
   `docs/reference/scripted-year-baseline.json` (`seed: "1"`, outcome
   `completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
   `profitCents: -23045970`, `harvestedCropLots: 0`) for year-scale context.

The reference artifact is a scripted farm-year baseline and contains no
per-day prompt-window transcript, so it cannot verify per-day trimming over a
full year. This limitation is recorded rather than papered over.

## Reproducing

From the repo root:

```sh
for p in prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/*.seed1.ts; do
  bun "$p"
done
```

Each script is deterministic and prints a JSON summary; no network or model
credentials are required.

