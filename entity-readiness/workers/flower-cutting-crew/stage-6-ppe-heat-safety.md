# Stage 6 — PPE, heat and safety

Verdict: **Not functional** for the crew. PPE stock, hazard factors, filings and heat injury are all live generically; none is connected to a flower cut, so a cutter without PPE or in dangerous heat suffers no flower-specific consequence.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower PPE/filing action |
| Reachable | Fail | No flower cut task to gate |
| Executed | Fail | No PPE/heat call for a cut |
| Effective | Fail | No incident consequence |
| Observable and recoverable | Fail | No PPE-gate alert for cutters |
| Settled and durable | Fail | No filing penalty tied to a cut |
| Repeatable and economical | Fail | No second cut under corrected PPE |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| PPE profiles are live | `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES:132` | Published stock classes | source-verified |
| Usable quantity is live | `src/farmbench/engine/labour-compliance.ts#usablePPEQuantity:162` | Bounds equipped hands | source-verified |
| Hazard factor is live | `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor:168` | Scales worker/owner injury rolls | source-verified |
| PPE purchase is live | `src/farmbench/engine/labour-compliance.ts#buyPPE:441` | Handler stocks PPE | source-verified |
| Filings are live | `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS:20`, `#fileLabourFiling:234`, `#advanceLabourComplianceNight:342` | Deadlines, penalties, once-a-year follow-up | source-verified |
| Heat injury is live | `src/farmbench/engine/safety-system.ts#heatInjuryFactor:73` | Daily temperature raises Night hazard | source-verified |
| Safety incidents are live | `src/farmbench/engine/safety-system.ts#safetyIncidentRate:7` | Rates for known work | source-verified |
| Design intent requires PPE/heat | `lat.md/compliance-trade.md:49-53`, `lat.md/weather.md:40` | PPE and heat documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `buy_ppe`/`file_labour_compliance` are generic; no flower context.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** No flower cut handler checks `usablePPEQuantity:162`.
4. **Engine mutation.** `ppeHazardFactor:168`/`heatInjuryFactor:73` mutate Night hazards generically.
5. **Scheduler / Night caller.** `advanceLabourComplianceNight:342` runs generically.
6. **Persisted state + invariants.** No flower PPE/filing stamp.
7. **Observation / alert.** No PPE gate for a cut.
8. **Ledger / NAV settlement.** No cut-specific filing penalty.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-05 (High). Fix: bind the flower-cut work order to `usablePPEQuantity:162`, `ppeHazardFactor:168`, `heatInjuryFactor:73` and `safetyIncidentRate:7`, and require `fileLabourFiling:234` before a cut where applicable; verify buying PPE clears the gate through a real handler. See `findings-and-fixes.md`.
