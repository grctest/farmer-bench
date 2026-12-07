# Verification

## Run identity

Seed 1 (repeat 2, 3), `standard`, full observability (also noisy/delayed/missing
where truncation matters), herd detail, baseline perturbation, standard
difficulty, pragmatist stance, 365 days (730 for long deadlines).

## Non-re-probed statements (explicit)

- **No runtime probe was run.** No minimal fixed-seed public-dispatcher probe was
  authorized; no calls or hashes are recorded.
- **No tests, lint, typecheck, `lat check`, full checks or live providers were run.**
- All verdicts are source-derived.

## Source-derived checks

| Check | Result | Symbol |
|---|---|---|
| Alerts ranked by severity/priority | pass | `prompt.ts#selectPromptAlerts` |
| Duplicate ids collapsed in the slice | pass for identical ids | `prompt.ts#selectPromptAlerts` |
| Notice ids are deduped at allocation | **fail** — suffixed instead | `ids.ts#uniqueNoticeId` |
| Critical alerts survive truncation | pass | `prompt.ts#truncatePromptToFloor` |
| Nearest deadlines survive truncation | pass | `prompt.ts#truncatePromptToFloor` |
| Enabling tool only shown when available | pass | `prompt.ts#visibleToolNames` |
| Unregistered tool reference flagged | pass once registry installed | `enabling-tool-integrity.ts#validateToolReference` |
| Registry asserted at boot | pass | `dispatcher.ts:384`, `registry.ts:667` |
| Strict validator wired | **fail (low)** — no callers | `enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` |
| Large results bounded with critical preview | pass | `dispatcher-transcript.ts#boundToolResultData` |
| Domain refusal vs harness taxonomy | pass by table; `RangeError` risk | `tool-codes.ts#classifyToolError` |
| Hidden critical alerts disclosed as unobservable | pass | `prompt.ts#buildDayPrompt` |

## Replay and year-boundary assertions

- Observation is derived from persisted state, so replay reproduces the same alert
  set for the same state.
- Deadlines use `yearIndex/day`, so they survive the day-365 boundary.
- Hidden critical alerts under reduced observability are recorded with
  `presentInPrompt:false` rather than silently dropped.
- **Open assertion:** duplicate notices are not collapsed at allocation (O1), so
  the prompt slice's dedupe is not guaranteed for re-emitted events.
