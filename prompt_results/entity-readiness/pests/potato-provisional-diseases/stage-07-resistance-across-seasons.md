# Stage 7: Resistance across seasons — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `resistanceFactorAfterSpray` constants 2 / 0.15 / +0.05 | `src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP:1516, #RESISTANCE_UNDERDOSE_INCREMENT:1519, #resistanceFactorAfterSpray:1527-1548` | source-verified | — |
| Live spray caller | `src/farmbench/engine/spatial-nutrients-spray-health.ts:861` | source-verified | — |
| Projection caller | `src/farmbench/engine/agronomy.ts#fieldMoaResistance:333-337 (live via observe-alerts.ts:1515, invariants.ts:500)` | source-verified | PF4 |
| `fieldPestQuality` consumes resistance as efficacy haircut | `src/farmbench/engine/agronomy.ts:1164,598-601` | source-verified | — |

## Complete trace

- **Handler:** Completed spray work orders -> `fieldMoaResistance` -> `fieldPestQuality` efficacy reset.
- **Engine mutation:** Work orders persist mode-of-action and completion tick; resistance recomputed from history each tick.
- **Observation:** observe-alerts.ts:1515-1522 raises same-mode resistance alert with `scout_field` enabling tool.
- **Invariants:** invariants.ts:500 recomputes resistance during `assertStateInvariants`.

## Findings raised in this stage

- PF4

## Regression proposals

- **Positive:** Repeated same-mode sprays on the host crop persist a lower efficacy reset and an alert appears.
- **Negative:** A single pass at full label rate leaves the streak below `RESISTANCE_SAME_MODE_TRIP` and no penalty is booked.
