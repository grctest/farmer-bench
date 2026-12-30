# Idle-agent observation

## Intent

- `lat.md/tools.md#Observations` says `buildObservation` publishes fields, herds, work orders, alerts, deadlines, notices, postings and bounded `opportunities`; `crewHint` is the labour nudge on a fresh farm.
- The prompt asks whether an idle agent still gets actionable alerts and a `crewHint`/profit-lever list, or an empty observation.

## Source verification

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) assembles the observation; line 6041 always publishes `crewHint: crewStrategyHint(state)`.
- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` feeds the bounded `opportunities` slice (up to 8; `MAX_OBSERVED_OPPORTUNITIES` at line 197).
- `src/farmbench/engine/labour-management.ts#crewStrategyHint` (line 154) returns a hint when no hands are employed: for the default run, `"crew: 0 hired; a solo run is viable — hire_worker and delegation are optional"`.
- `src/farmbench/engine/observe.ts` merges audit alerts, cash-flow alerts and domain alerts into `alerts` and publishes deadlines/cash-flow.

## Runtime probe (seed 1)

From the manual public-tool no-op probe:

- Initial (day 1, morning): `crewHired: 0`, `crewHint` present, **8 opportunities**, **18 alerts**, 7 deadlines, 0 notices.
  - Opportunities included `sell_cull` (planning), `crop` (`plant_field`), `herd` (`manage_livestock`), `health` (`schedule_health_programme`), `bootstrap_herd` (`buy_livestock`) and `buy_ppe`.
  - Alerts included `reserve:feed:H-001` (high, `manage_livestock`), `farmplan:unfiled` (medium, `record_farm_plan`) and machine condition service alerts.
- Terminal (day 327, morning, bankrupt): 8 opportunities, **34 alerts**, 976 notices, 499 actionable notices, `crewHint` still present.
  - Terminal alerts included `cash_flow:payable_wall`, an open incident (`INC-0-220-947148`), `weed:F-001:seedbank` and machine-condition service alerts.

The idle agent is therefore **not** given an empty observation; it sees actionable levers and alerts throughout the run. The `crewHint` is advisory rather than a hard prompt to hire, and the opportunity list stays at the bounded cap of 8.

## Verdict

**Pass** — actionable observation, `crewHint` and bounded profit-opportunity list are present for a do-nothing agent.
