# Stage 7 — Settlement check

## Question

Compare advice against realized state at settlement; is hidden truth ever disclosed indirectly through a notice or alert?

## Intended contract (docs)

`lat.md/tools.md#Observations` (lines 19–25) says notices and alerts are part of the agent-visible projection and that observations expose farm truth without leaking internal state. `lat.md/information-programs.md#Advice and rumours` says rumours/advice are observations, never state changes (`RumourItem.stateChange: false`, `info-network.ts:193`).

## What works

- The `get_advice` handler writes only a balanced ledger posting (`professional_fees`/`cash`), `workedHoursToday`, and `adviceVisits` into state (`info-advice.ts:187-233`). It creates **no** notice or alert, so there is no state-backed path for the observation value to reach the notification surface.
- Live-caller trace confirms no consumer of `observation.value`/`observation.error` exists anywhere in `src/`: `publishedObservation` appears only at `info-advice.ts:185` and `:250`. No settlement, alert, or report code reads those fields.
- Full-year probe (`probes/probe-settlement.ts`, seed 1): 1460 phases advanced (`finalClock: {yearIndex:1, day:1, phase:'morning', ticks:1460}`), 8 `get_advice` calls interleaved with 8 `get_observation` reads, 1180 distinct notice strings collected, 0 alert strings. Scanning every notice/alert string for the distinctive published value `450.67` and error `9.33` produced `noticeLeakHits: []` and `alertLeakHits: []`.
- Rumours are explicitly non-mutating and stamp `stateChange: false`; the orientation probe's sample rumour carried that flag.

## What is broken or missing for an AI agent

- No leak was found at settlement. The withholding failure is entirely at the tool-response boundary (stage 5), not in notices, alerts, reports, or settlement.
- Caveat: the scan covered notice/alert strings from `get_observation` snapshots at 200-tick intervals plus the final observation, not every intermediate ledger entry or transcript record. However, the code trace (no writer of advice fields into notices) makes a hidden disclosure path structurally implausible, so this is a coverage limitation rather than a finding.
- Paid advice does leave a state trace (`adviceVisits` counter and a `professional_fees` posting), so an agent can observe that it paid, but not what it learned — which is consistent with the honesty contract.

## Fix

1. No leak fix required at this stage. Add a regression assertion that `get_advice` never emits a notice/alert containing the observation's numeric fields, to preserve this property.
2. If `error` is removed under F1, re-run this probe unchanged to confirm the settlement surface stays clean.

## Evidence citations

`lat.md/tools.md#Observations:19-25`; `src/farmbench/engine/info-network.ts#RumourItem:181-194`; `src/farmbench/tools/registry/info-advice.ts:187-233`; `probes/probe-settlement.ts`; `probes/out-settlement.json` fields `phasesAdvanced`, `noticeCount`, `alertCount`, `noticeLeakHits`, `alertLeakHits`, `finalClock`; `probes/out-run-seed1.json` (`steps: 1460`, `navCents: 21175513`).
