# Stage 5 — Nightly progression

Do unmitigated incidents worsen and damage assets at night? **The wiring is real, but the progression is not.** `advanceIncidentsNight` runs in the canonical Night domain pass on both crewed and owner-only farms, and posts a balanced loss entry. However, it posts a single flat charge once, flips the incident to `escalated` with `lossPosted: true`, and then stops. There is no per-day worsening, no compounding, and no way to respond once escalated.

## What works

- `advanceIncidentsNight` is wired into the shared Night pass: `runNightDomainPasses` calls it at `src/farmbench/engine/labor-system.ts:546`, between worker-performance and reproduction. That pass is reached on owner-only farms at `:597-601` and on crewed farms at `:942-944`, so the mechanic is not skipped when `state.labour` is absent. [[lat.md/machinery-labor#Labor]]
- The function computes `now = yearIndex*365 + day` and `elapsed` since `openedYearIndex`/`openedDay`, and for an `open`, not-yet-posted incident with `elapsed > profile.deadlineDays`, posts `lossPerDayCents` to `losses`/`cash`, sets `status: 'escalated'` and `lossPosted: true`, and recomputes `finance.cashCents` (`src/farmbench/engine/emergency-response.ts:256-305`). This is a genuine ledger/state mutation. [[lat.md/finance-night#Night finance internals]]
- Escalated/open incidents remain visible: `incidentAlerts` includes both statuses (`emergency-response.ts:314-318`) and `buildObservation` merges them (`observe.ts:943`). [[lat.md/tools#Observations]]
- Night ordering is deterministic and hash-ordered; incident progression sits in the static system set, so `runTick` completeness checks are unaffected ([[lat.md/simulation#Tick ordering]], [[lat.md/simulation#Farm state and invariants]]).

## What is broken or missing for an AI agent

- **F-05 — "lossPerDay" is charged once, not per day.** The guard `incident.lossPosted` (`:269-272`) makes the charge one-shot; the field name and playbook `lossPerDayCents` (`:18,28`) imply recurring damage. After the first overdue Night the incident is `escalated`, so `status !== 'open'` is true and no further loss ever accrues (`:268-274`). A flood left unattended for 100 days costs the same $220 as one left for 3 days.
- **No progressive worsening of assets.** `advanceIncidentsNight` never touches `state.machinery`, `state.structures`, or a floodwater accumulator; `escalated` is a label plus a flat cash debit. The `deadlineDays: 2` for flood (`:29`) is the only timing knob, and `elapsed <= 2` means the loss fires first on the third day.
- **Response is impossible after escalation.** `respondToIncident` rejects any incident whose `status !== 'open'` with `PRECONDITION_FAILED` (`:191-193`), so an agent that misses the 2-day window cannot mitigate at all — even though $220 has been charged and the flood `EventState` may still be active for its 12 ticks. There is no recovery path or `enablingTool` on the rejection.
- **Deadline is invisible in orientation.** Neither `incidentAlerts` (`:308-325`) nor the `Flash flood` event alert (`observe.ts:886-892`) publishes `deadlineDay` or days remaining, so the agent cannot tell when the one-shot loss will fire.

## How to fix

1. Decide the intended semantic and make name and behavior agree: either rename to `flatLossCents` or charge `lossPerDayCents` on every Night while `status === 'open'` and `elapsed > deadlineDays`, bounded by `MAX_INCIDENTS`/season end.
2. Have escalation also degrade exposed assets (or raise floodwater) through the same action-effect seam proposed in Stage 4, so "worsens" means physical damage, not just a status label.
3. Allow `respond_to_incident` on `escalated` incidents (charging a higher late-response cost) so a missed deadline is recoverable, and expose `deadlineDay`, `daysOverdue`, and `lossPerDayCents` in `incidentAlerts` with `enablingTool:'respond_to_incident'`.
4. Add a seeded integration test: open a flood incident, advance 1/2/3/10 Nights with no response, and assert the intended per-day loss schedule and asset condition deltas.

## Evidence

Source-verified: `emergency-response.ts:18,28-29,191-193,256-305,308-325`; `labor-system.ts:546,597-601,942-944`; `observe.ts:943`; `agronomy.ts:779-790,1005-1010` (physical flood effects, uncoupled). Runtime dispatcher probe unavailable (environment EIO), see folder README.
