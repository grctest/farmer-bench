# Stage 7: Settlement diff

Does the changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?

- Stage gate: Settled + Repeatable/economical
- Verdict: Not verifiable

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Purchases are real cash costs | Pass | `info-economy.ts:375`, `:522`, `:723`, `:990` |
| Decisions downstream of information exist | Pass | spray gate (`field-work.ts:400`), irrigation (`imagery.ts:308`) |
| A paid run and a baseline run were executed at seed 42 | **Not run** | no dispatcher probe authorized |
| Cash / NAV / lot diff was measured | **Not measured** | requires runtime |

## Trace

- Tool/schema: all purchase + downstream tools.
- Registration/availability: as above.
- Handler: n/a for the diff.
- Engine mutation: yes, in a real run.
- Scheduler/Night caller: settlement at season end.
- Persisted state/invariants: final cash/NAV/lots.
- Observation/alert: n/a.
- Ledger/NAV: the object of the diff.
- Source symbol: `src/farmbench/tools/registry/info-economy.ts:269`
- Evidence class: source-verified for costs; runtime unavailable for the diff

## What works

The preconditions for ROI (real cost, real decision link) exist for scouting and imagery.

## What is broken or missing for an AI agent

There is no A/B evidence that paid information pays back. Source inspection cannot prove a dispatcher path succeeds, and the brief forbids a dispatcher probe, so the ROI claim remains unproven rather than disproven.

## How to verify later

With authorization, run seed 42 twice for 365 days: baseline with no info purchases, treatment buying `scout_field_visit` (pest) on one field and following the treatment flag. Diff final cash, NAV and lot composition; a positive delta is ROI, a negative one is net cost. Not run here.
