# Stage 1 — Damage applied once

Requirement: hail, frost and heat factors must reduce yield and quality once, not once per claim.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | Loss factors in `src/farmbench/engine/timing-curves.ts`: `frostKillFactor` (248), `floweringHeatYieldFactor` (699-717; the `floweringHeatFactor` wrapper at 275 is not imported by the live path), `shatterLossFactor` (720); `lodgingLossFactor` (743) is advisory-only by its own contract (736-742) | source-verified |
| Reachable | `frostKillFactor` via `frostKillGate` (`agronomy.ts:834-845`); `floweringHeatYieldFactor` in the flowering kill gate (`agronomy.ts:1804-1821`); `shatterLossFactor` imported by harvest completion (`crop-completion-harvest.ts:139`) | source-verified |
| Executed | Applied while computing harvested yield/quality, not in any claim handler | source-verified |
| Effective | Insurance indemnity is derived from the harvested shortfall (`src/farmbench/engine/finance/insurance-night.ts:268`), so a claim cannot re-apply a weather factor | source-verified |
| Observable | Harvest/grid quality views report the result of the single application | source-verified |
| Settled/durable | Yield/quality persists in crop completion state | source-verified |
| Repeatable/economical | Filing aid or a response does not touch the yield factor again | source-verified |

## Trace

The weather loss factors are pure functions consumed in the agronomy kill gates and harvest completion. Neither `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:92-219`) nor `respond_to_incident` (`src/farmbench/tools/registry/emergency-response.ts:53-94`) imports them or mutates yield. Insurance pays on the measured shortfall at year end (`insurance-night.ts:268-366`), and aid pays a per-acre amount. So the same loss is not *re-damaged*; the question of whether the same loss is *re-paid* is [stage-2-recovery-ceiling.md](stage-2-recovery-ceiling.md).

No finding: this stage is fully functional.
