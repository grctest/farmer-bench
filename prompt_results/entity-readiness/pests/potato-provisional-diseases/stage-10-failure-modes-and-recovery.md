# Stage 10: Failure modes and recovery — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Out-of-stage pressure is zeroed | `src/farmbench/engine/agronomy.ts#pestPressureComponents:539-549` | source-verified | — |
| Insufficient funds / label / duplicate / calibration guards are specific | `src/farmbench/tools/registry/field-work.ts#spray_field:142-189; application-constraints.ts#checkApplicationLabel:343, #DUPLICATE_SPRAY:966, #LABEL_RATE_EXCEEDED:964` | source-verified | — |
| Rejections return unchanged `state` | `src/farmbench/tools/registry/field-work.ts handler rejection branches` | source-verified | — |

## Complete trace

- **Guard paths:** Out-of-stage -> zero pressure; no cash -> `INSUFFICIENT_FUNDS`; label/PHI -> `LABEL_VIOLATION`/state stamp; weather wash -> `sprayEfficacyForField`; duplicate -> `DUPLICATE_SPRAY`.
- **Caller-forged efficacy:** No efficacy argument in `spray_field`/`process_value_added_batch`; advisory `pestTreatmentDecision.efficacy` cannot post state.
- **Non-destructive:** All rejections return the original `state` with a specific code and enabling tool.

## Findings raised in this stage

- PF2
- PF7
- PF8

## Regression proposals

- **Positive:** Each guard returns a specific code, leaves state untouched and names a recoverable next tool.
- **Negative:** A rejected duplicate spray leaves no second work order and no cash movement; retry after the window succeeds once.
