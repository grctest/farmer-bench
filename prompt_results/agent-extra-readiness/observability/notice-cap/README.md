# Notice-cap audit

Prompt source: `prompts/extra-prompts/observability/02-notice-cap-farmer.md`.
Lens: notice truncation, id-sort semantics and counts keep the agent's view
stable and honest.

## Method

Source-only audit. Per `prompt_results/_rerun/RULES.md` no dispatcher probe,
live provider, app run or test suite was executed; every finding cites a
`file#symbol` with its caller chain, and runtime behaviour is marked **not
re-probed**. Docs read: non-test `lat.md` only (`core-primitives.md#Identifiers`,
`tools.md#Observations`, `runner-internals.md#Observation and result caching`)
plus `README.md`.

## Verdict

PASS WITH FINDINGS. The engine-side cap is real and honest: exactly 100 notices
survive, the visible list is id-sorted, `noticeCount` is the full merged total
and `noticesDropped = noticeCount - visible`. The defects are in *how* the slice
is chosen and what happens after it: the priority protection is pond-only and
unbounded (so a pond burst can hide a withdrawal notice), and the provider
prompt then re-trims the id-sorted list to its last 25 without updating the
reported drop counts.

Severity counts: **1 High, 2 Medium, 4 Low** (7 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-notice-production.md` | 2. Notice production |
| `stage-03-cap-mechanics.md` | 3. Cap mechanics |
| `stage-04-id-sort-semantics.md` | 4. Id-sort semantics |
| `stage-05-count-integrity.md` | 5. Count integrity |
| `stage-06-enabling-tool-loss.md` | 6. Enabling-tool loss |
| `stage-07-dedup.md` | 7. Dedup |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (line 31)
- `src/farmbench/engine/observe-views.ts#buildObservationTail` (line 4246;
  notices at 4526-4576)
- `src/farmbench/engine/observe.ts#buildObservation` (line 3336)
- `src/farmbench/core/ids.ts#uniqueNoticeId` (line 198),
  `#stableNoticeId` (line 185), `#uniqueId` (line 134)
- `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 494; notice trim at
  693-700)
