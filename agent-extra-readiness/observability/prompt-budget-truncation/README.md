# Prompt-budget-truncation farmer — readiness audit index

Scope: one narrow systems lens — **does final prompt-window trimming preserve decision-critical alerts, deadlines and enabling tools, and is it live, observable and lossless?** The audit runs fixed `--seed 1` probes through the public tool/provider surface (deterministic `ScriptedProvider`, cross-checked with `MockProvider`), drives a busy late-season day whose assembled observation overflows the discovered window, and captures the per-run `transcript.json` artifact used by the report/timeline tooling. It does not audit broad farm profitability, home life, succession, or unrelated tech trees. No live model provider was invoked.

## Probe setup

All observed results below were produced by actually running the repository through Bun ≥ 1.3.14 with `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-12`; the working Bun lives at `/workspace/.tools/bun`. `bun run farmbench smoke --seed 1` passed (`smoke_completed`, 4 phases, 1460-tick horizon implied). Probe scripts lived only under `/tmp/opencode/probe-observability-12/` — no code, `src/`, `tests/`, or `lat.md/` file was modified and nothing was committed. Busy-day states were derived from a real `--seed 1` `createRun` with controlled synthetic notice/alert load to force overflow; the seed-1 no-op run advances to day 340 in 1356 `endPhase` ticks, and a realistic day-340 observation is 9,176 prompt chars with no alerts/notices and no overflow — so overflow is a genuine busy-day property, not a seed artifact.

Probes actually executed:

| Probe | Command / call | Observed |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | `smoke_completed`, `seed:"1"`, 4 phases advanced |
| Window discovery | `discoverObservationChars` × 5 | explicit→5000/`explicit`; scripted-with-model(2000 tok)→8000/`model-context:2000`; mock-with-model(1500)→6000; no models→12000/`default`; throwing `listModels`→12000/`fallback:list-error`, `degraded:true` |
| Tool exposure | `availableTools(createSession(createRun({seed:'1'})))` + prompt text | 406 available tools; text `Available tools:` line carries 200; `get_observation` index 0, `activate_work_order` 26, `repair_machine` 142 |
| Reachability | `invokeTool(session,'get_observation',{})` | `ok:true`, `code:"OK"`, data present |
| Busy day assembly | `buildObservation` on seed-1 day-340 state + 60 long notices + 40 alerts (1 high first) | 60 notices, 40 alerts (first `event:E-HIGHCRIT`, severity high), 4 deadlines, all with enabling tools |
| Busy-day windows | `buildDayPrompt` at 12000/9000/7000/5000/3000 | every budget `overflow:true`, `estimatedChars:25346`, `trimmedSections:[notices,alerts,events,yesterday]`, high alert absent, all 4 deadline ids present in text |
| Alert trim (critical) | 31 alerts (high at index 0), tuned budget 14500 | `overflow:false`, `trimmedSections:[alerts,events]`, high alert **absent**, low alerts present; control budget 16000 (no trim) high alert present |
| Overflow settlement | `runProviderDay(..., {maxObservationChars:10})` | `outcome:"context_overflow"`, `requestCount:0`, adapter `invocations:0`, 1 transcript entry `errorCode:"CONTEXT_OVERFLOW"`, `channel:"none"`, `promptChars:10400`; written to `transcript.json` |
| Oversized read | `boundToolResultData` on 729,761-byte observation | `truncated:true`, 2000-char preview; `"deadlines"` at JSON index 728,922 and first deadline id absent from preview |
| Enabling-tool text line | slice membership on seed-1 prompt | deadline tools `report_crop_loss`/`pay_estimated_tax`/`file_tax_return`/`get_upcoming_obligations` present; `refuel`(idx 211), `get_power_status`(232), `file_labour_compliance`(297) absent |
| Transcript cap | 5001 `recordTranscriptEntry` calls, no persistence | 5000 retained, `E-0` evicted, `E-5000` last |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — observe and enabling tools are registered, routed, and callable on a fixed-seed run; the text line is capped at 200 of 406.
2. [Window discovery](02-window-discovery.md) — `discoverObservationChars` explicit/model/default/degraded paths and their observability.
3. [Prompt assembly](03-prompt-assembly.md) — `buildDayPrompt` renders alerts, deadlines and the `Available tools:` line before any trimming.
4. [Overflow detection](04-overflow-detection.md) — the busy day where `estimatedChars` exceeds `maxPromptChars`, and what the session does about it.
5. [Trim steps](05-trim-steps.md) — each cut (notices, alerts, transcript, postings, events, yesterday) in order, and the wrong-tail alert bug.
6. [Deadline survival](06-deadline-survival.md) — approaching deadlines survive trimming but are never delivered on overflow.
7. [Enabling-tool survival](07-enabling-tool-survival.md) — tool named by the deadline survives on seed 1; other enabling tools fall past the 200-name text cut.
8. [Evidence and settlement](08-evidence-and-settlement.md) — `transcript.json`, report/timeline consumers, and whether the agent received/acted on the deadline/tool.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — alert trimming keeps `slice(-25)` of a high→low priority-sorted list, dropping the highest-severity alerts while keeping low-priority ones (`prompt.ts#buildDayPrompt`).
2. **Critical** — a busy day overflows the discovered window even after all trims; `runProviderDay` aborts with `CONTEXT_OVERFLOW` and zero provider invocations, so the agent never sees the day's deadline/tool.
3. **High** — oversized `get_observation` reads become a 2000-char preview that omits the `deadlines` field entirely (`dispatcher-transcript.ts#boundToolResultData`).

## Documentation grounding

Design intent read: all 59 non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/providers.md#Session loop` (19–23), `lat.md/providers.md#Fidelity and perturbation` (25–29), `lat.md/providers.md#Prompt module` (37–41, the 25-notice/5-transcript/200-name caps and 12k window), `lat.md/tools.md#Observations` (19–25, alerts/deadlines/pendingInputs), `lat.md/runner-internals.md#Turn transcripts` (7–11) and `#Guards, limits, and validation` (19–23), `lat.md/simulation.md#Phase clock` (7–11), `lat.md/cli-commands.md#Replay, timeline, and diff` (19–23), `lat.md/architecture.md#Run lifecycle`.
