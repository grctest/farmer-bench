# Stage 11: Profit, invariants and repeatability — `corn_rootworm`

Verdict: **Not verifiable (source-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| pressure/resistance persist across year | `agronomy.ts:315-338`; `state/invariants.ts#assertStateInvariants` | source-verified | PASS |
| loss reaches scored lot | `crop-completion-harvest.ts:1037-1048,1072-1079`; `scoring.ts#scoreFarmRun` | source-verified | PARTIAL — V-05 |
| second-season host path | `pests.ts#PEST_PROFILES:99-112` | source-verified | PASS by arithmetic |
| single-seed profitability | not run | not re-probed | Not verifiable |

**Trace/analysis:** a second season on corn/corn_early preserves resistance via work-order history and pressure via seeded state. The advisory treatment cost (V-02) and unsettled loss band (V-05) prevent an honest entity-profit figure; no dispatcher probe was performed. Technical support partial; economic viability not verifiable from a source-only audit.
