# Stage 5 — Interaction with the enterprise — `lime`

Lime reaches yield/grade through `phQualityFactor` on persisted soil pH; dependent reads consume field state, not caller claims.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `phQualityFactor` consumed by agronomy | source-verified | PASS | src/farmbench/engine/agronomy.ts:1403 |
| `phQualityFactor` consumed by nutrient demand | source-verified | PASS | src/farmbench/engine/nutrient-demand.ts#phQualityFactor:675 |
| Harvest settlement carries lime status/staleness | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1478-1488, 2027-2029 |
| Quality factor folds into cumulative quality | source-verified | PASS | src/farmbench/engine/agronomy.ts:1164 |

## Full trace

- **Public tool/action + exact schema.** No separate enterprise tool; effect reaches `get_field_status`.
- **Registration/availability.** As prior stages.
- **Handler.** Completion persists pH and lime record; no caller label trusted.
- **Engine mutation.** `phQualityFactor` in agronomy and nutrient-demand; staleness at harvest.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`.
- **Persisted state/invariants.** `field.soil.ph`, `field.lime`; invariants.
- **Observation/alert.** `get_field_status` pH/lime readouts.
- **Ledger/NAV.** Graded lots priced from persisted quality.
- **Exact source symbols.** `agronomy.ts:1403`; `nutrient-demand.ts:675`; `crop-completion.ts:1481`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effect chain source-complete; no runtime delta.
