# Stage 2 — Evidence gate

The agent must produce evidence that actually gates issuance: a paid lab test or filed practice log with no matching field action must issue zero credits. **The live verify tool is genuinely evidence-gated against state, not a `practiceVerified` boolean supplied by the caller.**

## What works

- `verify_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:1399-1467`) resolves the record and program, gathers `fieldId`/`loggedActions`/`practice` from the call (`:1427-1440`) and delegates to `verifyEcosystemCreditsFromState` (`:1433-1441`), returning `REJECTED` with `accepted:false` and reasons when the gate fails (`:1455-1463`).
- `verifyEcosystemCreditsFromState` (`src/farmbench/engine/ecosystem-markets.ts:332-382`) requires `ecosystemEvidenceValid(evidence, record, state)` (`:345-351`), then `ecosystemFieldPracticeEligible` (`:352-364`) and issues only one crop year of credits via `verifyEcosystemCreditsForYear` (`:368-376`).
- The state-backed branch of `ecosystemEvidenceValid` (`:182-195`) checks the field exists, acres do not exceed field acres, and every claimed action is in `state.extendedSystems.operationsLog` with `filedByAgent === true` and a matching `targetId`. `file_log_entry` writes exactly that shape (`src/farmbench/tools/registry/records.ts:20`; `src/farmbench/engine/operations-log.ts:193-208`).
- `ecosystemFieldPracticeEligible` (`:207-240`) uses `evaluatePracticeEvidence` (`src/farmbench/engine/verification.ts:429`) and `requiredActionsForPractice` (`ecosystem-markets.ts:199-204`) to require practice-specific actions (spray/IPM → `spray`, harvest → `harvest`, otherwise `plant`). Issued credits come from `ecosystemCreditUnits` (`:107-127`) with measurement uncertainty netted (`:125`) and a bound quote stored at `:273-276`. [[lat.md/environmental-systems#Environmental systems#Environmental readiness integration]]

## What is broken or missing for an AI agent

- **F-05 — caller-controlled uncertainty can crash verification.** Both enrollment tools forward `measurementUncertaintyPct` straight into the record (`advanced-systems.ts:1329-1337`; `programs.ts:740-748`) without clamping. `ecosystemCreditUnits` throws `RangeError` outside `[0,100]` (`ecosystem-markets.ts:116-122`) and the verify handler has no try/catch (`advanced-systems.ts:1408-1465`), so a malformed value yields an uncaught tool error rather than `VALIDATION_ERROR`.
- **F-05 — the scenario artifact bypasses this gate.** `verifiedEcosystemState` calls `verifyEcosystemCredits` directly with `practiceVerified: true` and no evidence (`src/farmbench/runner/scripted.ts:997-1003`), so the committed cash evidence does not prove the gate.
- Agent-facing enrollment does not report which filed actions would satisfy the gate until after the record exists: `enroll_ecosystem_market_season` returns `pendingEvidence` reasons (`programs.ts:808`) but there is no preflight tool that names `requiredActionsForPractice` outcomes.

## How to fix

1. Validate/clamp `measurementUncertaintyPct` in both enrollment handlers and wrap the `verifyEcosystemCreditsFromState` call in a try/catch that returns `VALIDATION_ERROR` with the offending field.
2. Rebuild the credit scenario so it files `file_log_entry` rows and calls `verify_ecosystem_credits`, and add a negative counterfactual asserting an unlogged claim issues zero credits.
3. Publish the required action list for a practice in the enrollment result and in the observation slice.

## Evidence

Source-verified: `advanced-systems.ts:1399-1467,1329-1337`; `programs.ts:740-748,808`; `ecosystem-markets.ts:107-127,199-240,273-276,332-382`; `records.ts:20`; `operations-log.ts:193-208`; `verification.ts:429`; `scripted.ts:978-1008`. [[lat.md/environmental-systems#Environmental systems#Environmental readiness integration]] No fixed-seed probe result is available (F-09).
