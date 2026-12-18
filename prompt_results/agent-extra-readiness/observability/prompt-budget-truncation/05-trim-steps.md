# Stage 5 - Trim steps

## What this stage must prove

The prompt shrinks through a fixed, ordered, observable set of cuts that prefers losing
regenerable bulk (old postings, events, weather, yesterday) over losing decision records
(alerts, deadlines, enabling tools). The contract is
`src/farmbench/providers/prompt.ts#buildDayPrompt` and
`lat.md/providers.md#Agent observability`.

## The actual order

`trimSteps` (prompt.ts:701-872) runs top to bottom, stopping as soon as
`rendered.prompt.length <= maxPromptChars` (prompt.ts:873-881). Every applied step is
pushed onto `trimmedSections` (prompt.ts:878).

| # | Step name | Lines | What it cuts |
|---|---|---|---|
| 1 | `notices` | 702-708 | If >25 notices, keeps `slice(-25)` of the id-sorted list |
| 2 | `alerts` | 709-747 | Keeps the 25 highest-ranked alerts plus up to 8 extra deadline-bearing alerts; records dropped ids |
| 3 | `transcript` | 748-764 | If `value.activity.transcript` >5, keeps the last 5 |
| 4 | `postings` | 765-777 | Keeps the last 25 day postings |
| 5 | `events` | 778-790 | Keeps the last 25 day events |
| 6 | `infrastructure` | 791-799 | Removes the infrastructure view |
| 7 | `externalities` | 800-808 | Removes the externalities view |
| 8 | `activity` | 809-827 | Keeps the last 5 postings and 5 events |
| 9 | `tool-transcript` | 828-835 | Lowers the rendered "Today transcript" limit from 5 to 2 |
| 10 | `opportunities` | 836-846 | Empties opportunities (skipped only if `preserveDecisionSections`) |
| 11 | `weather` | 847-855 | Removes the weather view |
| 12 | `reputation` | 856-862 | Empties reputation |
| 13 | `yesterday` | 863-871 | Removes yesterday's results |

Then, if still over budget and `minPromptChars > 0`, the floor cut runs
(`truncatePromptToFloor`, prompt.ts:882-905).

## What works

- The order is explicit and deterministic, and the loop re-renders after every applied
  step with the cache disabled (`render(currentObservation, false)`, prompt.ts:880), so a
  step's effect is measured rather than assumed.
- The alert step is the one place with a decision-protective floor: it keeps the
  severity-ranked 25 and then up to 8 additional deadline-bearing alerts
  (`MAX_PROMPT_DEADLINE_ALERT_FLOOR`, prompt.ts:225, 718-726), recording dropped critical
  and deadline ids (prompt.ts:727-744).
- `trimmedSections` is recorded on the window and reaches provider-turn evidence
  (`promptWindowEvidence`, session.ts:526-528), and the dashboard prompt-budget view reads
  it (`src/_elysia/app/src/prompt-budget.ts#turnView`, prompt-budget.ts:58-61).

## What is broken or missing for an AI agent

1. **The first cut is the least protected one** (`PBT-01`). Notices are cut before alerts,
   deadlines or anything else, by lexicographic id order (prompt.ts:702-708;
   observe-views.ts:5233), with no actionability ranking and no dropped-notice evidence.
2. **No step reduces the sections that dominate the observation** (`PBT-02`). Fields,
   herds, work orders, readiness/herd care, finance, cash flow and storage are never
   trimmed. On a busy late-season day the only way to fit is the floor cut, which chops the
   serialized JSON at an arbitrary character. The engine notice cap alone (100) can exceed
   the 12k window: each notice carries an id, code, message, day/year/phase and a date
   object, so 100 notices are easily 15k-30k characters
   (`MAX_OBSERVED_NOTICES`, observe-views.ts:30).
3. **The `tool-transcript` step reports a trim without changing the observation object**
   (prompt.ts:828-835 returns `value`). `trimmedSections` therefore lists a section that was
   only a render-time limit change - accurate for the rendered prompt, misleading as a
   record of which observation fields were reduced.
4. **Magic numbers are duplicated between code and docs** (`PBT-17`): 25 notices, 5
   transcript entries, 25 postings/events, 25 alerts, 8 deadline extras and 8 dropped ids
   are literals in prompt.ts (222, 225, 227, 230, 583, 705, 712, 724, 768, 781, 814-815).
   The docs' "newest 25 notices" (`lat.md/providers.md` Agent observability, `lat.md/finance.md`
   Idempotent settlement and observation parity) already drifted from the code.
5. **Postings and events are cut twice** (25, then 5) and then can still be lost entirely to
   the floor cut; the window records only `postings`/`events`/`activity`, not how many rows
   were lost at each step.

## How to fix

- Reorder: drop regenerable bulk (weather, reputation, yesterday, old postings/events)
  before notices and alerts; rank notices actionably before slicing them; record every
  dropped id or count on `PromptWindow` (`PBT-01`, `PBT-02`).
- Add bounded trims for fields/herds/work orders (for example keep the field ids and the
  decision projection, drop the full per-zone detail) before falling through to the floor
  cut (`PBT-02`).
- Name and export the limits, and generate the doc sentence from them (`PBT-17`).
- Only push a step name when the observation content actually changed (`tool-transcript`).

## Evidence

Source-verified: prompt.ts:222-230, 583, 701-905; observe-views.ts:30, 5184-5234;
session.ts:524-528; `src/_elysia/app/src/prompt-budget.ts`:58-61.
Live caller chain: `season/attempt.ts#executeAttempt` → `providers/session.ts#runProviderDay`
→ `providers/prompt.ts#buildDayPrompt`. No runtime probe was run.
