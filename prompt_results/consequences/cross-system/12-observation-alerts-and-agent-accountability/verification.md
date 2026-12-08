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

## Enhancement pass

Re-verified against current source on the enhancement pass (no runtime re-probe;
no dispatcher probe authorized):

- **Re-verified in source:** O1 (`ids.ts:134-143,192-203`; the only stable-id
  check is `tick.ts:109-115`, env-gated and synthetic-keyed), O3
  (`enabling-tool-integrity.ts:139`, no caller), O4
  (`dispatcher-transcript.ts:192-250`, `limits.ts:28`).
- **Corrected:** O2 - a concrete unguarded handler is confirmed:
  `field-work.ts:136-168` throws raw `TypeError` for agent-controlled
  `samplingConditions`, classified `HARNESS_ERROR` at `tool-codes.ts:942-955`.
  O5 - `truncatePromptToFloor` does preserve dropped nearest-deadline and
  first-8 warning enabling tools (`prompt.ts:399-435,467-468`); the residual gap
  is retained-but-cut alerts and items beyond those slices (`:477`).
- **Invalidated:** none. **New:** none.

Queries used:
`grep function uniqueNoticeId|function uniqueId|function stableNoticeId`,
`grep function classifyToolError|HARNESS_ERROR`,
`grep validateRegisteredToolReferenceStrict`,
`grep decisionCriticalPreview|MAX_CRITICAL_RESULT_PREVIEW_CHARS|function boundToolResultData`,
`grep function truncatePromptToFloor|function selectPromptAlerts`,
`grep stableNoticeId`, `grep uniqueNoticeId`, `grep assertNoticeStableIdReemission`,
plus reads of `ids.ts`, `tool-codes.ts`, `dispatcher-transcript.ts`,
`prompt.ts`, `compliance.ts`, `field-work.ts` and `invariants-notice-dedup.ts`.

Evidence-class summary: all enhancement claims are **source-verified**; none are
runtime-probed. Counts: 3 confirmed / 2 corrected / 0 invalidated / 0 new.
