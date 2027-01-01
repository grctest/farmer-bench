# Prompt: The ration-and-FCR farmer

Static audit report for `prompts/scenario-prompts/49-ration-fcr-farmer.md`. Re-derived from current source on 2026-12-29. Remediation completed 2026-12-31.

## Verdict (post-remediation, 2026-12-31)

**Fully functional** — all ten open findings (RF-02, RF-03, RF-08, RF-05, RF-04, RF-06, RF-07, RF-09, RF-10, RF-11) are implemented at the root cause and covered by targeted regression tests. Evidence: source-verified plus targeted `bun test` runs (`tests/unit/agent-readiness-v6-ration-fcr-farmer.test.ts`, 14 pass; `tests/unit/agent-readiness-v6-body-condition-reserve.test.ts`, 17 pass; `tests/ration-copper-safety.test.ts`, 7 pass; `tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts`, 11 pass).

- **Technical support**: all seven stages have live, wired code paths (exposure → dispatch → Night mutation → observe → ledger/NAV), and the previously blocked ration/hazard recovery surface plus the observation/friction defects are fixed.
- **Economic result**: not re-probed in this pass. No fixed-seed 365-day run or public-dispatcher profitability probe was executed; no profitability claim is made.

> Source-level remediation and targeted regressions establish the fixed behaviors. They do not establish that a full 365-day dispatcher run is profitable.

## Current state (post-remediation)

| Stage | Verdict | Evidence | Notes |
|---|---|---|---|
| 1 Orientation | Functional | source-verified + targeted tests | RF-04/RF-05 fixed; reserves and winter-ration reads are state-derived; `herdRationStatus` names the next action |
| 2 Mix design | Functional | source-verified + targeted tests | RF-02 opt-ins reachable; RF-06 mix_tmr gated/documented; RF-09 integer quantities; RF-10 per-SKU hazard profiles |
| 3 Weather adjustment | Functional | source-verified + targeted tests | RF-08 failure readout names the reachable remedy; RF-05 thermal reads state-derived |
| 4 Delivery discipline | Functional | source-verified + targeted tests | RF-07 proportional allocation verified; switch penalty, bunk and sorting waste wired |
| 5 Growth | Functional | source-verified | unchanged; growth and FCR wired to tick, sale and NAV |
| 6 Hazards | Functional | source-verified + targeted tests | RF-02 allowHazard reachable; RF-10 composition coverage; RF-11 distinct hazard bands |
| 7 Profit | Not re-probed (economic) | source-verified | accounting chain consistent by source inspection; profitability not re-probed |

## Fixed seed and run context recorded for this audit

| Item | Value |
|---|---|
| Seed | `1` (planned probe seed; probe **not** executed — no operator authorisation) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:70`, `runner/results.ts:602`) |
| Opening scenario | canonical starting farm, `buildStartingState()` (`src/farmbench/engine/scenario.ts:516`) |
| Opening livestock / active domain | `H-001` layer herd, 60 head, `daysSinceBirth: 126`; domain `livestock` active |
| Opening feed stock | `L-002` `layer-ration` 2,000 kg / 76,000 cents (`scenario.ts:180-203`) |
| Opening water asset | `state.structures` id `water_system`, condition 70 (`scenario.ts:145-152`) |
| Horizon | 365 days, four phase ticks per day (Morning/Afternoon/Evening/Night) |

## Evidence classes used

- **source-verified** — read from the current `src/` tree in this pass.
- **committed-artifact** — not relied on for current status.
- **runtime-probed** — none. No `bun test`, check chain, provider, or dispatcher probe was run.
- **historical** — prior report notes only.
- **targeted-regression (2026-12-31 remediation)** — `bun test` on the new and adjacent suites listed under the post-remediation verdict; still no full 365-day dispatcher probe.

## Pre-remediation stage snapshot (original audit, 2026-12-29)

> Retained for audit history. The current post-remediation state is the table above.

| Stage | Verdict | Evidence class | Blocker |
|---|---|---|---|
| 1 Orientation | Partially functional | source-verified | RF-04, RF-05 |
| 2 Mix design | Partially functional | source-verified | RF-02, RF-06, RF-09 |
| 3 Weather adjustment | Partially functional | source-verified | RF-08 |
| 4 Delivery discipline | Partially functional | source-verified | RF-01 resolved, RF-07 (doc drift) |
| 5 Growth | Functional (source) | source-verified | none blocking |
| 6 Hazards | Partially functional | source-verified | RF-02, RF-10 |
| 7 Profit | Not verifiable | source-verified (source only) | no runtime probe |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-mix-design.md](stage-02-mix-design.md)
- [stage-03-weather-adjustment.md](stage-03-weather-adjustment.md)
- [stage-04-delivery-discipline.md](stage-04-delivery-discipline.md)
- [stage-05-growth.md](stage-05-growth.md)
- [stage-06-hazards.md](stage-06-hazards.md)
- [stage-07-profit.md](stage-07-profit.md)
