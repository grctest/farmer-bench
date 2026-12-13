# Stage 6 - Quiet hint

## Contract

`quietDayHint` must be null whenever a warn-or-worse alert or a near deadline
exists, so it never claims quiet while a warning is present.

## What works (source-verified)

`src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (111-135):

- returns null for any unfinished work order (112-115);
- returns null for any obligation or scheduled item within 3 days
  (116-130), with a year wrap for obligations;
- returns null for any zone alert at `warn` or `critical` (131-134);
- otherwise returns "Quiet day: no scheduled events, running work orders or
  near-term deadlines."

It is consumed by `end_phase` in the morning (`tools/registry/clock.ts:98-105`)
and recorded on a sleep result (`runner/dispatcher.ts:1589`). Tests reference it
(`tests/unit/engine/enh-slice-28.test.ts:57,71`;
`tests/unit/runner/agent-i-observability.test.ts:566`).

## What is broken or missing

- **P-02 (Medium):** the check only covers raw zone alerts. A critical cash-flow
  wall (`cashFlowAlerts`), herd-health alert, disease/quarantine, incident,
  security, weather-extreme or bankruptcy-adjacent notice is invisible to it, so
  the morning can be labelled "Quiet day" while a critical non-zone alert is
  active. The doc comment narrows the promise to zone/pen alerts
  (`zone-observation.ts:107-110`), but the hint string itself does not, and the
  persona cross-check expects it never to claim quiet over a warning.
- The hint ignores `state.notices` entirely, including notices that carry
  enabling tools.
- Its obligation wrap heuristic (`365 - day + dueDay`) differs from the
  deadline projection's current-year pinning (`observe-alerts.ts:272-287`), the
  same ambiguity as the deadline-horizon audit's D-03.

## Evidence

| Claim | Source |
| --- | --- |
| Hint logic | `realism/zone-observation.ts:111-135` |
| Live consumers | `tools/registry/clock.ts:98-105`; `runner/dispatcher.ts:1589` |
| Tests | `enh-slice-28.test.ts:57,71`; `agent-i-observability.test.ts:566` |
| Non-zone alerts ignored | `zone-observation.ts:131-134` vs `observe.ts:3964-3972` |

Hint correctness in a seeded season: **not re-probed**.
