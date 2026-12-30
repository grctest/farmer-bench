# Prompt: The ration-and-FCR farmer

Static audit report for `prompts/scenario-prompts/49-ration-fcr-farmer.md`. Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** — source-verified, runtime not re-probed.

- **Technical support**: all seven stages have live, wired code paths (exposure → dispatch → Night mutation → observe → ledger/NAV), but one High defect blocks the advertised ration/hazard recovery surface, and several Medium observation/friction defects remain.
- **Economic result**: not established. No fixed-seed 365-day run or public-dispatcher probe was executed in this pass; no profitability claim is made.

> A source-only audit can establish a defect or an impossibility. It does not establish that any dispatcher path succeeds at runtime.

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

## Rotate-and-fix summary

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
