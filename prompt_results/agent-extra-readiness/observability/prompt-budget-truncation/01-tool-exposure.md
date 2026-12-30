# 01 — Tool exposure

## Scope

Are the observe tool and the enabling tools named by deadlines, alerts and
notice contracts registered, routed by the dispatcher, and callable from a
fixed-seed scripted run? (`prompts/.../12-prompt-budget-truncation-farmer.md`
§3.1; `lat.md/providers.md#Session loop`; `lat.md/tools.md#Observations`).

## What the contract says

- The provider loop rebuilds the observation per round and trims it to the
  discovered context window (`lat.md/tools.md#Observations`).
- `TOOL_REGISTRY` is the single tool-name authority; `noticeEnablingTool`
  validates every hint against the live registry so a text-only agent never
  follows a phantom tool (`lat.md/providers.md#Cross-cutting provider and
  observation`).
- `providerToolsForSession` projects phase-available schemas; the text
  `Available tools:` line lists at most `MAX_PROMPT_TOOL_NAMES = 200` names
  while native tool schemas carry the complete surface (`lat.md/providers.md#Prompt
  module`).

## What works

`probe-01` (fresh `--seed 1` run) resolves every tool the prompt names:

| Tool | Registered | Provider-visible | Available on session |
|---|---|---|---|
| `get_observation` | yes | yes | yes |
| `get_upcoming_obligations` | yes | yes | yes |
| `activate_work_order` | yes | yes | yes |
| `repair_machine` | yes | yes | yes |
| `manage_livestock` | yes | yes | yes |
| `file_report` | yes | yes | yes |
| `enroll_insurance` | yes | yes | yes |

`invokeTool(session, 'get_observation', {})` returns `OK` with 18 alerts, 7
deadlines and 0 notices on day 1; `get_upcoming_obligations` returns `OK` with
the documented keys (`horizonDays`, `items`, `deadlines`, `overdueCents`, …).
The session exposes 520 available tools.

## What is broken or missing for an agent

- **The tool surface is enormous in schema characters.** `probe-06` measures
  `providerToolsForSession(session, 'baseline')` at **520 tools / 1,816,083
  chars** of JSON schema. The text line shows at most 200 of the 520 names
  (`Available tools: … (+320 more in native schemas)`), so a text-only channel
  cannot discover 320 tools at all, and when the same schema char count is
  charged against the prompt budget (see below), the model-derived window
  collapses.
- **The schema count is charged to the text prompt budget only for
  model-derived windows** (`session.ts:773-778`): with
  `contextSource: model-context:32768` the `toolSchemaChars` is 1,816,083,
  `maxPromptChars` becomes 0 and the prompt is cut to the 3,999-char floor
  (`probe-06`). That is a tool-surface problem as much as a window problem —
  the native schema payload cannot fit any realistic context window.

## Evidence

- `source-verified`: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
  `src/farmbench/providers/prompt.ts#visibleToolNames` (line 335),
  `MAX_PROMPT_TOOL_NAMES = 200` (line 223),
  `src/farmbench/providers/prompt.ts#providerToolsForSession`.
- `runtime-probed-seed1`: `probes/probe-01-tool-exposure.seed1.ts` /
  `.seed1.out`; `probes/probe-06-enabling-tool-survival.seed1.ts` /
  `.seed1.out`.
- Finding reference: [findings-and-fixes.md](findings-and-fixes.md) F1 (prompt
  budget collapse), F7 (evidence fields).

