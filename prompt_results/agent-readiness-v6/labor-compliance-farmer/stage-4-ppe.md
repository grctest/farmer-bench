# Stage 4: PPE — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — PPE measurably cuts injury rolls, but quantity only matters up to one unit per employed hand and the result hides that cap.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Four (+1) PPE profiles | `PPE_PROFILES` `labour-compliance.ts:132-154` (respirator 0.5, gloves 0.8, goggles 0.85, hearing 0.9, applicator 0.35) | source-verified | pass |
| Integer quantity + stock caps | `Number.isSafeInteger(quantity) && >=1` `:460-463`; `MAX_PPE_LINES` `:467-469` | source-verified | pass |
| Cash posting | `costCents = profile.costCents*quantity` `:470`; ledger in `buyPPE` remainder | source-verified | pass |
| Hazard factor from stock | `ppeHazardFactor` `:168-179` = min of profile factors for lines with `usablePPEQuantity>0` | source-verified | pass |
| Quantity beyond presence | `usablePPEQuantity` caps at employed heads `:162-165`; extra units do not lower factor further | source-verified | gap (F2) |
| Live injury callers | `labor-system.ts:360` (rollInjury), `machinery-system.ts:368`; `safetyIncidentRate` `safety-system.ts:7` used `labor-system.ts:219` | source-verified | pass |
| Owner injury path | `rollInjury` `labor-system.ts:184`, owner call `:941` | source-verified | pass |

## Complete trace
- **Tool**: `buy_ppe` (compliance, M/A/E), aliases `ppeId/ppe_id`, `quantity` via `numberArg` `compliance.ts:850-855`.
- **Observation**: `get_labour_compliance_status` includes `ppeAllocation` and `ppeHazardFactor` `:882-883`.
- **Invariants**: PPE ids validated `state/invariants-extra.ts:373`.
