# Stage 4 — Verification (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` requires state-backed evidence: credits must resolve to a real field, agent-filed practices and a yearly measurement check; paper-only claims must be rejected.

## Exposed / reachable / functional — fully ready (live tool path)

- The live `verify_ecosystem_credits` tool (`src/farmbench/tools/registry/advanced-systems.ts#verify_ecosystem_credits:1402-1466`) calls `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts#verifyEcosystemCreditsFromState:332-382`), the integrity path explicitly described as "the live verify tool should call" (`:327-331`). The old self-asserted boolean path at the tool is gone.
- `verifyEcosystemCreditsFromState` requires `ecosystemEvidenceValid(evidence, record, state)` (`:345-351`): non-empty `fieldId`, agent-filed `loggedActions` matching the field and practice, and `record.acres <= field.acres` (`ecosystemEvidenceValid:169-196`). It then requires `ecosystemFieldPracticeEligible` (`:352-364`), which checks required practice actions (`plant`/`spray`/`harvest`, `requiredActionsForPractice:198-204`) against the operations log via `evaluatePracticeEvidence` (`:228-237`).
- `verifyEcosystemCreditsForYear` (`:296-325`) enforces one verification per crop year (`:302-304`) and issues exactly one year of credits (`:311-316`), and is now live through `verifyEcosystemCreditsFromState` (`:368-376`) — the old "dead helper" finding is resolved.
- A rejected claim sets `status:'rejected'`, `creditsIssued:0` (`:347-350,358-362`); result data echoes `accepted` and `reasons` (`advanced-systems.ts:1455-1463`), so an agent learns why paper enrollment failed.

## Broken / missing for an AI agent

- The *published reference/driver* does not exercise this gate: `verifiedEcosystemState` (`runner/scripted.ts:978-1008`) calls `verifyEcosystemCredits` directly with `practiceVerified:true` and **no evidence** (`:997-1003`), so `energy_biogas_ecosystem_credits` and the `credit_response` driver verify through the legacy path. The score band therefore proves settlement/NAV sensitivity, not integrity.
- No dedicated verification-readiness hint (e.g. "you need 1 logged `plant` action on field X") is returned to the agent before it calls verify; it must infer the required actions from documentation/tool results.

## How to fix

Route `verifiedEcosystemState` through `verifyEcosystemCreditsFromState` with filed operations-log actions from the driver's own planting work, so the published band exercises the same gate as the agent; add a `missingEvidence` preview to `get_ecosystem_markets` listing required actions per record.
