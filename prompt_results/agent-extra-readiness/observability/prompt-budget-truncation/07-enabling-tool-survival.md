# 07 — Enabling-tool survival

## Scope

Confirm the tool named by the surviving deadline or alert still appears in the
text `Available tools:` line after trimming
(`prompts/.../12-prompt-budget-truncation-farmer.md` §3.7;
`lat.md/providers.md#Agent observability`).

## What the contract says

- `visibleToolNames` "enforces `MAX_PROMPT_TOOL_NAMES = 200`, front-loading
  enabling tools named by severity-ranked alerts, deadlines, notices and due
  herd care before expansion levers and the generic tail"
  (`lat.md/providers.md#Agent observability`).
- `noticeEnablingTool` validates every hint against the live tool registry, so
  an alert never points at a phantom tool
  (`lat.md/providers.md#Cross-cutting provider and observation`).

## What works

- **Enabling-tool survival in the text line is robust**, because
  `visibleToolNames` is called with `observationForPrompt` — the untrimmed,
  severity-ranked observation — not with the trimmed view (`prompt.ts:660`).
  In `probe-06` with a `paused_operator` work order (`machine breakdown`), the
  alert message names `repair_machine` and `activate_work_order`, both appear
  in the text tool line, and the tool line also carries `manage_livestock`
  (feed alert), `record_farm_plan`, `get_nutrient_status` etc.
- `probe-05` day 260 confirms the approaching deadline's enabling tool
  (`pay_estimated_tax`) is present in the text tool line even when the deadline
  row itself was dropped from the prompt.
- The 200-name cap is disclosed to text-only callers: the line ends with
  `(+320 more in native schemas)` for the 520-tool surface (`probe-03`).

## What is broken or missing for an agent

- **Survival in the text line does not mean the agent can reach the tool.** A
  text-only caller cannot see the 320 tools outside the 200-name slice, and
  native schemas are 1,816,083 chars. Also, any tool named only by a dropped
  notice is still in the slice via `observation.notices`, but the notice that
  explains *why* the tool matters is gone (`probe-04`: all actionable notices
  were dropped by the notice trim).
- **A tool name can appear with an action suffix** in `enablingTool` (e.g.
  `manage_poultry action=register` in `probe-06`), which does not appear
  verbatim in the line (`false` for the literal string). The agent has to parse
  the action hint; the plain tool name is what the line lists.
- **The tool line is built once per render from the untrimmed observation**, so
  if the untrimmed observation's enabling tool is not in the registry the hint
  is dropped; there is no evidence field that the tool line was derived from a
  different view than the observation body.

## Evidence

- `source-verified`: `src/farmbench/providers/prompt.ts#visibleToolNames`
  (lines 335-390), `MAX_PROMPT_TOOL_NAMES` (line 223),
  `src/farmbench/providers/prompt.ts#buildDayPrompt` tools line (lines 657-668),
  `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`.
- `runtime-probed-seed1`: `probes/probe-06-enabling-tool-survival.seed1.ts` /
  `.seed1.out`.
- `time-injected-seed1-state`: `probes/probe-05-deadline-survival.seed1.ts`.
- Finding references: F1 (schema payload), F3 (notice trim), F7.

