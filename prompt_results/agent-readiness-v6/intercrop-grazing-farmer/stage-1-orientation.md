# Stage 1: Orientation — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified): status reads disclose companion identity, forage, rest, parasite load and termination eligibility; enabling-tool disclosure is now present in observation but the dedicated status read remains count-only.

## Scope

`get_intercrop_status` (`*`), `get_field_status` (`*`), `get_herd_status` (`*`); companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `get_intercrop_status` entry, order 154, phase `*`, `readOnly: true`, domain `field_work` | source-verified |
| Reachable | No phase/cash prerequisite; active domains `field_work`/`livestock` | source-verified |
| Executed | Read-only `invoke` builds field projection; no mutation | source-verified |
| Effective | Projects `ageDays`, `forageKgHa`, `nitrogenCreditKgHa`, `restDays`, `parasiteLoad`, `minimumTerminationAgeDays`, `terminationEligible`, `qualityFactor` | source-verified |
| Observable | Alerts now published via `observe-views.ts`; `field:*:cover_ready` alert names `terminate_intercrop`; status still `alerts: <count>` only | source-verified |
| Settled | Read-only; no ledger/NAV effect | source-verified |
| Repeatable | Stable across ticks | source-verified |

## Positive path

An agent reads companion identity, age, standing forage, rest days, parasite load, N credit, termination eligibility and quality factor, plus an observation alert naming `terminate_intercrop`.

## Negative / guard path

A bare field is omitted from the companion list; the status tool returns neutral values. **L-60-1r:** the status tool itself never names `plant_intercrop`/`graze_cover_crop`/`terminate_intercrop`; only the observation layer does.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 154)
- src/farmbench/engine/intercropping.ts#intercropAlerts#coverTerminationReady#intercropFactor
- src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection#salesAlertEnablingTool
- src/farmbench/engine/observe-views.ts (intercropAlerts publisher)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
