# Stage 5: Economic threshold and treatment — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `economicThresholdPressure = clamp(cost/(cropValue*maxLoss*efficacy))` | `src/farmbench/engine/pests.ts#economicThresholdPressure:642-679` | source-verified | — |
| Live as vertebrate pressure floor | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor:450-456` | source-verified | — |
| Profile cost is advisory in pestTreatmentDecision; live weed ladder uses different costs | `src/farmbench/tools/registry/field-work-advisory.ts:163; application-constraints.ts#WEED_TOOL_ECONOMICS:1428` | source-verified | PF1 |
| `spray_field` enforces label/PHI/REI/buffer/calibration; efficacy not caller-set | `src/farmbench/tools/registry/field-work.ts#spray_field:142-189; application-constraints.ts#checkApplicationLabel:343` | source-verified | — |

## Complete trace

- **Public tool / schema:** `spray_field` (field-work.ts:142) requires product_id + rate_l_ac; price/efficacy are not caller arguments.
- **Handler:** Book work order; gate via `checkApplicationLabel`, `harvestAllowed`, `reentryAllowed`, `bufferMet`, `rateWithinLabel`.
- **Engine mutation:** Work order queued/complete; `fieldMoaResistance` and `sprayEfficacyForField` read completed sprays.
- **Persisted state:** Work orders with `effectData.kind='spray_field'`; no entity-specific cost posted for the audited profile.
- **Ledger / NAV:** Chemical purchase charges inventory/cash through the spray handler, not the PEST_PROFILES cost.

## Findings raised in this stage

- PF1
- PF10

## Regression proposals

- **Positive:** A label-compliant spray at threshold books the published control cost and the persisted efficacy floor.
- **Negative:** A caller-supplied `efficacy` or `costCentsPerAcre` key is ignored; a sprayed but unselected profile leaves state unchanged (current defect).
