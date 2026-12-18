# Stage 6 - Enabling-tool loss

Question: can a dropped notice be the one carrying an enabling tool, given
notices have no severity field?

**Result: yes, at every layer, and nothing in the cap protects enabling tools.**
The engine's actionable-first rule is the only protection, and it ranks by
recency, then hoists pond notices. The prompt's 25-entry cut has no such rule at
all. The tool name itself usually survives in the `Available tools:` line, but
the link between the event and its tool is lost.

## No severity field

- `src/farmbench/engine/state/record-state.ts#NoticeState` has no severity
  (lines 32-45); `src/farmbench/engine/observe.ts#NoticeObservation` has none
  either (lines 2043-2056). `AlertObservation` does (lines 2005-2041).
- `lat.md/tools.md#Observations` and `lat.md/runner-internals.md#Observation and
  result caching` describe the notice slice but publish no severity contract;
  the prompt itself warns not to assume critical notices are prioritised.

## How a notice becomes "actionable"

`src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (lines 4561-4581)
resolves, in order:

1. `source.enablingTool` persisted on the notice;
2. `mappedNoticeTool(code)` through the private `NOTICE_TOOL_BY_CODE` table
   (lines 4406-4532, 125 code entries mapping to 68 distinct tools);
3. `salesAlertEnablingTool({ id })`, a prefix heuristic over the id
   (lines 4583-4633).

`buildObservationTail` then classifies `enablingTool !== undefined` as
actionable (lines 5200-5205). Anything not resolved by those three rules is
"passive" and is evicted first.

## M2 - The actionable/passive split is not state-derived and has no coverage gate

- **Evidence:** the code table is hand-maintained and incomplete relative to the
  notice codes the engine emits. Concrete notices with a real next step that are
  absent from the table and carry no persisted `enablingTool`:
  - `TILE_BLOWOUT` - repairable tile, repair order queued
    (`src/farmbench/engine/agronomy-field-weather.ts`, lines 190-246);
  - `BURST_PIPE` - emergency irrigation repair
    (same file, lines 277-297; the repair path is `repair_burst_pipe` in
    `lat.md/land-water.md`);
  - `APIARY_WINTER_LOSS` - colony management (`src/farmbench/engine/bees.ts`,
    lines 1646-1652);
  - `HERD_PREVALENCE` - herd health read
    (`src/farmbench/engine/livestock-tick.ts`, line 1231).
  Each is classified passive and is therefore dropped before any actionable
  notice, even a purely advisory cold-exposure row.
- **Alias dead end:** `mappedNoticeTool` validates a reference against
  `new Set(Object.values(NOTICE_TOOL_BY_CODE))` - the *raw* table values - after
  `enablingToolCoverageReport` internally applies `resolveEnablingTool`
  (`src/farmbench/engine/enabling-tool-aliases.ts`, lines 8-31). The two table
  entries that need aliasing are exactly the two that fail:
  `APIARY_HOLD_COUNTDOWN -> get_apiary_status` resolves to
  `get_apiary_quality`, which is not in the raw set; `FLOWER_COOLER_READOUT ->
  hold_flowers` resolves to `hold_produce`, likewise absent. Static replay of
  the same logic over the table prints `accepted? false` for both. So the alias
  map documented in `lat.md/tools.md#Tool contracts and perception` never
  resolves these table entries.
- **No gate:** `scripts/check-enabling-tools.ts` scans refusal literals in
  `src/farmbench/tools/**`; it does not scan engine notice emitters or this map,
  so a new notice code silently joins the passive tier.
- **Impact:** the "actionable-first" guarantee is only as good as a partial
  lookup table. An agent can lose a notice that names a required next action
  while keeping advisory rows.
- **Fix:** derive severity/actionability from notice state (code -> domain ->
  enabling tool) with a coverage assertion that every emitted notice code has an
  entry or an explicit `noAction` classification; validate mapped tools against
  the live registry via `findTool`, not the table's own values.

## H1 (cross-reference) - The prompt cut ignores actionable status entirely

`src/farmbench/providers/prompt.ts#buildDayPrompt` slices the id-sorted list to
its last 25 (lines 701-708). Unlike alerts, notices get no ranking, no
deadline floor and no enabling-tool retention. `truncatePromptToFloor`
(lines 378-484) preserves critical alerts with their enabling tools but has no
notice branch because notices have no severity. Detail in
[04-id-sort-semantics.md](04-id-sort-semantics.md).

## Partial mitigation that does work

`src/farmbench/providers/prompt.ts#visibleToolNames` (lines 316-371) pushes
`notice.enablingTool` for the full pre-trim notice list, after severity-ranked
alerts and deadlines and before generic expansion tools, into the 200-name
`Available tools:` line. So the tool is usually still callable by name - but the
agent no longer knows *which* notice it belonged to, and the notice's message
(context, entity id, deadline text) is gone. Tool names are also lost if the
actionable list itself exceeds 200 (`slice(0, maxNames)`, line 370).

## L4 - Notices never wake or interrupt

`src/farmbench/runner/phase-controller.ts#criticalAlertIds` (lines 60-63)
delegates to `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`,
which fires only for critical zone/pen stress, pen health or active withdrawal
(`lat.md/runner-internals.md#Phase control and reflection`). `parseSleepRequest`
and `shouldWakeEarlyForAlerts` never read notices. A multi-day sleep therefore
cannot be interrupted by any notice, and a notice dropped by the cap is not
recoverable from the observation after waking unless it is still inside the
slice - only `get_notices` paging can find it.

## What works (not findings)

- The engine keeps actionable notices ahead of passive ones and publishes the
  actionable total (`actionableNotices`).
- `get_notices` can page the persisted rows once the agent knows to look.
