# Stage 4 - Critical survival

## Contract

Critical alerts, deadlines and enabling tools must survive truncation, and any
loss must be flagged.

Docs:
- `lat.md/providers.md#Agent observability` - "The prompt pipeline preserves
  severity, enabling tools and critical fields under truncation." On overflow
  `truncatePromptToFloor` "retains dropped critical alerts with enabling
  tools", and `PromptWindow` publishes `droppedCriticalEnablingTools` "so a
  dropped count cannot hide an unreachable remedy".
- `lat.md/runner-internals.md#Turn transcripts` - the 512 KiB bound is "the
  boundary that keeps a large observation from consuming the agent's context
  while preserving decision-critical fields."

## What works

- **Structured alert/deadline preservation in the bounded tool result.**
  `decisionCriticalPreview` (`dispatcher-transcript.ts:185-243`) keeps up to 8
  high/critical alerts and up to 8 deadlines, and reports
  `alertsDropped`/`deadlinesDropped` plus `droppedAlertIds`/`droppedDeadlineIds`
  beyond the cap. It reads both a full observation (`alerts`, `deadlines`) and
  a delta (`changes.alerts`, `changes.deadlines`).
- **Withdrawal and pen-health alerts are high enough severity to survive.**
  `WITHDRAWAL_ACTIVE` is emitted as `critical`
  (`src/farmbench/engine/zone-observability.ts:698-709`) and
  `criticalWakeAlerts` treats any `WITHDRAWAL_ACTIVE` as wake-worthy
  (`src/farmbench/engine/realism/zone-observation.ts:88-104`). Zone alerts are
  merged into the observation (`observe.ts:4679-4687`) with severity mapped
  `critical -> critical`, `warn -> medium` (`zone-observation.ts:45-69`).
- **The prompt-side floor cut preserves critical material and flags losses.**
  `truncatePromptToFloor` keeps up to 8 critical alerts, 8 deadlines, dropped
  critical ids, nearest deadlines and `criticalEnablingTools`
  (`prompt.ts:378-484`). The 25-alert ranked slice keeps deadline-bearing
  warnings through a floor (`prompt.ts:709-746`), and the window records counts
  and ids (`prompt.ts:917-950`).

## What is broken or missing for an AI agent

### F3 (Medium) - Herd care is never preserved because the extractor looks at the wrong path

Live-caller chain: `boundToolResultData` (`dispatcher-transcript.ts:246`) ->
`decisionCriticalPreview` (`dispatcher-transcript.ts:185`) reads
`record['herdCare']` at line 232. But the observation nests herd care under
`readiness.herdCare`:
`Observation.readiness` (`observe.ts:3336-3342`) is populated in
`buildObservation` at `observe.ts:4625-4638` (`herdCare: herdCareWithDueDay(...)`
at 4633). `grep herdCare src/farmbench` finds no top-level producer: the only
occurrences are the nested interface and the readiness literal. A raw
`Observation` therefore never satisfies `Array.isArray(record['herdCare'])`,
and the `critical.herdCare` branch is dead for the exact payload the stage is
about. The existing test only exercises top-level `deadlines`/`alerts`
(`tests/unit/engine/p0-observation-pipeline.test.ts:102-131`), so the gap is
uncovered.

### F3b (Medium) - Enabling tools are dropped past the eighth alert and for notices

- `critical['alerts']` keeps only `wakeWorthy.slice(0, 8)`
  (`dispatcher-transcript.ts:216`). Alerts 9+ survive only as ids in
  `droppedAlertIds` (`criticalRecordIds`, lines 170-179, 219), which carries no
  `enablingTool`, no `deadlineDay` and no message. The prompt path explicitly
  treats that as unacceptable (`droppedCriticalEnablingTools`,
  `prompt.ts:908-916`); the tool-result path does not.
- `decisionCriticalPreview` never reads `notices`, although
  `NoticeObservation` carries `enablingTool` and the notice slice can be up to
  `MAX_OBSERVED_NOTICES` = 100 (`observe-views.ts:30`). A truncated read whose
  only actionable content is a notice loses the enabling tool.
- The prompt-side `unobservableCriticalAlerts` is the only place a critical
  alert hidden by the fidelity transform is recorded - see F9 below.

### F9 (Medium) - Critical alerts hidden by the observability level are never disclosed to the agent

Live-caller chain: `buildDayPrompt` (`prompt.ts:497`) computes
`unobservableCriticalAlerts` at `prompt.ts:544-561` and writes it only into
`PromptWindow` (`prompt.ts:937-939`, interface at `prompt.ts:81-92`).
`PromptWindow` is returned to `runProviderDay` as evidence
(`session.ts:783-818`); it is never rendered into the prompt string, and no
tool result carries it. So the agent never sees the "presentInPrompt: false"
accountability record. (The generic observation's `observability.notes` says
records may be missing, but not which critical ids or enabling tools.)

Related divergence (see also F8 in stage 5): at `delayed`, `applyObservability`
drops every alert whose `expiresAtTick` is still in the future
(`observability.ts:226-230`) - i.e. exactly the active critical ones - while
`applyAgentObservability` does not touch alerts at `delayed`
(`observability.ts:440-443`, `CURRENT_DAY_KEYS` at 292-298). The same run level
therefore hides different critical alerts depending on which read the agent
uses.

### F1 (High, shared) - The critical block can be cut before the agent sees it

Because the conversation slice keeps only the first 2,000 characters
(`conversation.ts:142-144`), the `critical` object - which begins after the
digest - can be cut mid-JSON and `preview` is always the first casualty when
`criticalText` is at its 1,200-character cap. A preserved critical field that
never reaches the model is not preserved. See
[03-digest-and-preview.md](03-digest-and-preview.md).

### F13 (Low) - Removals are invisible to the critical extractor

`changedRecords` (`dispatcher-transcript.ts:161-168`) reads an array or
`{added, changed}` and ignores `removedIds`. In delta mode a removed critical
alert or deadline simply disappears from `critical` with no `removed` list and
no dropped count.

## How to fix

1. **F3:** read `record.readiness?.herdCare` (and `changes.readiness` if the
   delta ever carries it). Add a test built from a real `buildObservation`
   payload with a due herd-care row, mirroring
   `p0-observation-pipeline.test.ts:102-131` but asserting
   `critical.herdCare`.
2. **F3b:** for alerts beyond the cap, emit `{id, severity, enablingTool,
   deadlineDay}` stubs rather than bare ids; add `notices` (id, code, message
   prefix, enablingTool) to the critical families with the same caps.
3. **F9:** render the unobservable critical ids and enabling tools into the
   prompt (or the bounded result) with an explicit
   `"hiddenByObservability": true` marker, and make one fidelity transform
   authoritative for both the observation and generic reads (F8).
4. **F1:** keep `critical` as the first field after `truncated`/`limit` and cap
   it so it always fits inside the conversation slice.
5. **F13:** include `removedIds` as a `removedCritical` list with the same id
   cap.
