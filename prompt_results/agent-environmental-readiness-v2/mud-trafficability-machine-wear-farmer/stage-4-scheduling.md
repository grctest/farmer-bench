# Stage 4 — Scheduling

Question: does the scheduler refuse or reschedule blocked work, not just warn?

## Design intent

`lat.md/season-workflows.md` defines work windows that close when fields are unfit.

## What works (source-verified)

- `scheduler/index.ts` emits `WORK_ORDER_PAUSED` (`:749,781,818,846`) with an `advance_one_day` enabling tool and auto-resumes work when the field becomes `trafficable` again.
- A separate frozen-pause path in `machinery-system.ts:262` uses live `soilTrafficabilityReason`.

## What is broken / missing for an AI agent

- **F-02:** the main activation gates (`:827,1072,1432,1490`) use `field.trafficable`; a `trafficOverrideFor` cast bypasses the gate without a priced tool argument (F-05).

## How to fix

Drive all activation gates from live soil truth and expose a priced, auditable `trafficOverride` argument.
