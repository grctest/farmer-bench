# Stage 7 - Enabling-tool survival

## What this stage must prove

Every alert, notice or deadline retained in the prompt names a tool the agent can actually
call, and the text tool surface still lists that tool after the 200-name cap and the floor
cut. The contract is `lat.md/providers.md#Agent observability`,
`lat.md/tools.md#Tool contracts and perception` and
`src/farmbench/providers/prompt.ts#visibleToolNames`.

## What works

- The text tool line is decision-first: `#visibleToolNames` (prompt.ts:321-371) pushes the
  enabling tools of severity-ranked alerts, then deadlines, then notices, then
  `manage_livestock` for due herd care, and only then expansion, information-domain and
  profit-lever tools, then the generic tail, sliced at `maxNames` (default 200).
- Enabling tools are validated before display. `noticeEnablingTool` maps a notice code
  through `NOTICE_TOOL_BY_CODE` and `#mappedNoticeTool` only accepts a reference that
  `src/farmbench/engine/enabling-tool-integrity.ts#enablingToolCoverageReport` resolves
  (observe-alerts.ts:4551-4581). `installRegisteredToolNames(providerVisibleTools())`
  (registry.ts:973) means a placeholder cannot be advertised.
- Legacy names are normalized (`ENABLING_TOOL_NAME_ALIASES` via `resolveEnablingTool`,
  observe-alerts.ts:4547-4549, 4579), so `get_apiary_status`/`hold_flowers` cannot become
  phantom ids.
- The floor payload keeps enabling tools for critical alerts:
  `criticalEnablingTools` is deduplicated from all critical alerts (including dropped ones)
  and capped at 25 (prompt.ts:419-428, 461).
- `PromptWindow.droppedCriticalEnablingTools` reports enabling tools of critical alerts
  removed by the alert slice (prompt.ts:908-916).

## What is broken or missing for an AI agent

1. **The 200-name cap hides more than half the registry** (`PBT-09`).
   `MAX_PROMPT_TOOL_NAMES` = 200 (prompt.ts:217) against 517 registered tools
   (`docs/reference/tools.json`). Enabling tools named by retained records are safe, but a
   tool that no record happened to name is cut by registry order. `EXPANSION_TOOL_NAMES`
   (prompt.ts:236-268) does not include the core verbs `plant_field`, `harvest_field`,
   `sell_spot`, `spray_field` or `buy_livestock`; they appear only through observation
   hints or their registry position.
2. **The floor cut can chop the tool line itself** (`PBT-09`, `PBT-14`). The
   `Available tools:` line sits near the top of the prompt (prompt.ts:629-648) and the floor
   cut keeps only `budget - needed` leading characters (prompt.ts:480-483). With a 4,000
   floor and a critical payload of about 1,000+ characters, the head is ~3,000 characters -
   less than the ~500-character offset plus the 3,878-character 200-name line. The critical
   payload carries up to 25 enabling tools but not the tool list, and nothing records which
   tool names were cut from the line.
3. **An enabling tool that is not available this phase disappears without a next-phase
   hint.** `pushActionable` skips names not in `availableTools(session)` (prompt.ts:331-335).
   At night or in reflection a `repair_machine` hint can vanish even though the record
   survives; the prompt does not say "available next phase".
4. **`droppedCriticalEnablingTools` is named as dropped but those tools are retained** in
   the floor payload's `criticalEnablingTools`. It is also capped at 8
   (`MAX_DROPPED_CRITICAL_ALERT_IDS`) while `criticalEnablingTools` allows 25
   (prompt.ts:423-428, 908-916), so the two lists cannot be reconciled.

## How to fix

- Raise the text cap or scale it with the prompt budget, add `CORE_TOOL_ARGUMENTS` keys to
  the priority set, and publish `toolsOmitted` (count plus first ids) on `PromptWindow`
  (`PBT-09`).
- Keep the tool line out of the floor's head cut: append the retained enabling-tool list to
  the critical payload, or render the observation before the tool line (`PBT-09`,
  `PBT-14`).
- Render unavailable enabling tools as `tool (next phase)` instead of dropping them.
- Rename/reconcile `droppedCriticalEnablingTools` with `criticalEnablingTools`, or record
  both the dropped and the retained ids in one field.

## Evidence

Source-verified: prompt.ts:217, 236-268, 321-371, 419-428, 461, 480-483, 629-648,
908-916; observe-alerts.ts:4547-4581; registry.ts:968-973;
`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.
Committed-artifact measurement: `docs/reference/tools.json` (517 tools) and the 200-name
line length computed from `docs/reference/tools/*.json` (3,878 chars).
Live caller chain: `season/attempt.ts#executeAttempt` → `providers/session.ts#runProviderDay`
→ `providers/prompt.ts#buildDayPrompt` → `providers/prompt.ts#visibleToolNames`. No runtime
probe was run.
