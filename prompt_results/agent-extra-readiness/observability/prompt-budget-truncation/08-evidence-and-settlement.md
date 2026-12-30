# 08 — Evidence and settlement

## Scope

Does `transcript.json` show the agent received, and acted on, the deadline /
enabling tool — or was it dropped from the prompt? Is the window evidence
persisted and observable? (`prompts/.../12-prompt-budget-truncation-farmer.md`
§3.8, §2).

## What the contract says

- Each attempt pushes a `TranscriptEntry` carrying prompt fingerprint, call
  channel, token usage, latency and error code; provider errors end the day
  instead of throwing (`lat.md/providers.md#Session loop`).
- `report` and `timeline` attach/consume the `archive.json`/`transcript.json`
  paths; `timeline` falls back to the persisted store transcript
  (`lat.md/cli-commands.md#Replay, timeline, and diff`).
- Provider turns are persisted for the operator dashboard's prompt-budget
  review (`src/_elysia/app/src/routes/runs.ts:1009`).

## What works

- **Window disclosure is persisted per turn.** `probe-07` runs a busy
  late-season scripted day (day 260, paused `machine breakdown` work order) and
  `result.transcript` carries `promptChars: 11999`, `trimmedSections`,
  `truncated: true`, and the tool calls `["repair_machine",
  "get_machinery_status"]` for the morning turn. The same fields feed
  `promptBudgetView` in the dashboard transcript route.
- **The agent received the alert and acted on it.** The prompt text in
  `probe-07` contains the work-order alert naming both `repair_machine` and
  `activate_work_order`; the scripted provider called `repair_machine`; the
  state settles (`machine.outOfService === true`, `readyTick: 1040`,
  `repairVendor: 'dealer'`, postings = 13). The call is recorded in the
  transcript with `errorCode: null`.
- A per-run transcript artifact in `TranscriptTimelineEntry[]` shape was
  captured at `probes/probe-07-transcript.seed1.json` (4 turns), matching what
  `runTimeline` expects from `${dir}/transcript.json`.

## What is broken or missing for an agent

- **`transcript.json` is consumed but never produced.** `report.ts:25` and
  `timeline.ts:47` read `${dir}/transcript.json`; a repo-wide search finds no
  writer (`Bun.write`/`writeFile` of a transcript). `timeline` silently falls
  back to the stored transcript (`transcriptSource: 'store'`), so the file is
  an optional artifact that no run creates. The prompt explicitly asks to
  "capture the per-run `transcript.json` artifact used by the report and
  timeline tooling" — in practice the persisted store transcript is the only
  real source.
- **`MAX_TRANSCRIPT_ENTRIES` (5,000) splices the oldest entries.** `probe-09`
  pushes 5,001 entries and the first entry (the only `repair_machine` evidence)
  is removed (`earliestEnablingToolEvidenceSurvived: false`). With persistence,
  `session-commit.ts:102-108` does the same after a phase commit. Any
  cross-day "why was that tool called" evidence past 5,000 calls is gone; only
  the last entries survive, and today's prompt transcript is limited to the last
  5 (`tool-transcript` → 2).
- **An oversized read can lose its own critical preview.** `probe-08` shows
  that when the critical slice exceeds 1,200 chars, `criticalPreviewText`
  replaces arrays with `"N item(s)"` (e.g.
  `CRITICAL: {"truncated":true,"alerts":"2 item(s)","deadlines":"8 item(s)",…}`),
  dropping alert/deadline ids, and the raw `preview` tail is a char slice of
  JSON (not parseable). For a 512 KiB cap this is rare for the current
  observation (~98 KB day 1), but a large read can hit it.
- **`MockProvider` cannot drive a day loop.** `probe-10` returns
  `outcome: "agent_failure"`, `failureClass: "no_action_response"`,
  `errorCode: "response is not valid JSON"` because `MockProvider` emits
  `` `mock response to: …` `` rather than a fenced JSON call envelope. It is
  therefore not a usable cross-check for the prompt window; `ScriptedProvider`
  is.
- **Year-scale evidence is limited.** No 365-day live dispatcher year was run
  (see [verification.md](verification.md)). The committed seed-1 reference
  artifact (`docs/reference/scripted-year-baseline.json`) records the scripted
  farm year as `completed`, `terminalNavCents: 12064668`,
  `profitCents: -23045970`, `harvestedCropLots: 0` — it is a scripted baseline,
  not a prompt-window transcript, so it cannot confirm per-day trimming over a
  full year.

## Evidence

- `source-verified`: `src/farmbench/cli/commands/report.ts` (line 25),
  `src/farmbench/cli/commands/timeline.ts` (lines 36-108),
  `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES` (line 17),
  `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (line
  548), `src/farmbench/providers/mock.ts#MockProvider`.
- `runtime-probed-seed1`: `probes/probe-07-evidence-and-settlement.seed1.ts` /
  `.seed1.out` + `probes/probe-07-transcript.seed1.json`;
  `probes/probe-08-bound-tool-result.seed1.ts` / `.seed1.out`;
  `probes/probe-09-transcript-cap.seed1.ts` / `.seed1.out`;
  `probes/probe-10-mock-crosscheck.seed1.ts` / `.seed1.out`.
- `time-injected-seed1-state`: `probe-07` day-260 clock.
- `committed-reference-artifact`: `docs/reference/scripted-year-baseline.json`.
- Finding references: F5 (`transcript.json`), F6 (critical preview), F9
  (canonicalHash crash), F10 (`MockProvider`).

