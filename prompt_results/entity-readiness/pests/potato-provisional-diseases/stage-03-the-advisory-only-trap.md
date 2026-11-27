# Stage 3: The advisory-only trap — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `pestDegreeDayPressure` has no caller in src or tests | `src/farmbench/engine/pests.ts:543` | source-verified | PF3 |
| `pestDailyGrowth` has no caller in src or tests | `src/farmbench/engine/pests.ts:682` | source-verified | PF3 |
| `pestLossBand` is called only inside pests.ts and by tests; reaches settlement transitively via pestSettlementEconomics | `src/farmbench/engine/pests.ts:428,623 -> crop-completion.ts:2198` | source-verified | PF4 |
| `projectResistanceTrajectory` is live in fieldMoaResistance | `src/farmbench/engine/agronomy.ts:333-337; observe-alerts.ts:1515; invariants.ts:500` | source-verified | PF4 |
| `pestTreatmentDecision` is advisory and alert-facing only | `src/farmbench/tools/registry/field-work-advisory.ts:163; pests.ts:389` | source-verified | — |
| `economicThresholdPressure` is live as the vertebrate pressure floor | `src/farmbench/engine/wildlife.ts:332,450` | source-verified | — |

## Complete trace

- **Public tool:** `scout_field` -> `pestEpidemiologyAdvice` (field-work.ts:450).
- **Handler:** field-work-advisory.ts:107-180 computes wetness, degree-days and `pestTreatmentDecision`; no settlement mutation.
- **Live callers found:** projectResistanceTrajectory (agronomy.ts:333), pestLossBand via pestSettlementEconomics (crop-completion.ts:2198), economicThresholdPressure (wildlife.ts:450).
- **No callers found:** pestDegreeDayPressure, pestDailyGrowth.
- **Ledger / NAV:** Advisory helpers post nothing; do not credit them as settlement.

## Findings raised in this stage

- PF3
- PF4

## Regression proposals

- **Positive:** An advisory read returns labelled economics that match the published profile bands and changes no persisted state.
- **Negative:** A settlement test that prices `pestDegreeDayPressure`/`pestDailyGrowth` asserts no state change and no caller.
