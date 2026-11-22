# Stage 4 — Verification

This is the heart of the audit's question: do credits require real stewardship? They do not. The live verify tool trusts `practiceVerified !== false` by default and never reads field state or the operations log. A better, evidence-mandatory, one-year verification function exists in the same module but has no caller, and the one argument that would carry evidence (`loggedActions`) cannot be expressed in the provider-facing tool schema.

## What works

- `verifyEcosystemCredits` (`src/farmbench/engine/ecosystem-markets.ts:151-180`) is a real state transition: it returns a record with `status: 'verified'` and `creditsIssued`, or `status: 'rejected'` with 0 when `practiceVerified` is false or supplied evidence fails `ecosystemEvidenceValid` (`:154-160`). It stamps `creditUnit`, `lastVerificationYearIndex` and `lastVerificationDay` (`:175-178`).
- `ecosystemEvidenceValid` (`:137-148`) does check non-empty `fieldId`, a non-empty `loggedActions` array of non-empty strings, and `evidence.practice === record.practice` — so *if* evidence is supplied, its shape and practice label are checked.
- `verify_ecosystem_credits` is registered in `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:1336-1414,1728`), finds the record and program, persists the verified record via `records.map` (`:1397-1411`), and returns code `OK` or `REJECTED` from the actual status.
- A stronger, state-backed verification helper exists elsewhere in the engine: `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts:115`) accepts `loggedActions` and checks for `missing_record:<action>` findings; it is wired to the `verify_task` scheduler tool (`src/farmbench/tools/registry/scheduler.ts:55,545`). [[lat.md/compliance-trade#Chain audit and verification]] documents this seam.

## What is broken or missing for an AI agent

- **Verification is self-asserted.** `practiceVerified: input['practiceVerified'] !== false` (`advanced-systems.ts:1369`) means an agent that omits the flag verifies any eligible practice. No field exists check, no operations-log lookup, no inspection, no program-specific evidence. [[lat.md/marketing-channels#Ecosystem markets]] describes "verification" as checking permanence; in code it is a boolean.
- **Evidence is optional and shape-only.** Evidence is attached only when both `fieldId` and a non-empty `loggedActions` array are present (`advanced-systems.ts:1370-1386`). Even then, `ecosystemEvidenceValid` only checks string non-emptiness and practice-label equality (`ecosystem-markets.ts:141-147`); it never compares `loggedActions` with `state.operationsLog` or field state. The state-backed `evaluateVerificationCheck` is not used here.
- **The evidence path is unreachable from the published tool schema.** All ecosystem tools use generated closed schemas (`src/farmbench/tools/registry.ts:234-247,368-390`; `additionalProperties: false` at `:241`). `loggedActions` is absent from `src/farmbench/tools/input-schema-fallbacks.json` (both the `verify_ecosystem_credits` entry and `all`), from `TOOL_ARG_KEYS_BY_NAME`, from `V3_HANDLER_ARG_KEYS`, from `COMMON_TOOL_ARG_KEYS` and from `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:16-107,115-237`). A provider tool-call carrying `loggedActions` is rejected by the published schema. [[lat.md/tool-domains#Schema fallbacks]]
- **The good helper is dead.** `verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:186-210`) requires mandatory evidence, enforces one verification per year and issues one year's credits; definitive repo scan finds only its definition. The live tool calls the legacy multi-year path (`advanced-systems.ts:1364`).
- **Caller-seeded uncertainty.** `measurementUncertaintyPct` is accepted from the same tool call (`advanced-systems.ts:1387-1395`), bypassing the measurement regime declared in the catalog.
- **No enabling tool on rejection.** A `REJECTED` result has no `enablingTool` and no notice; the agent is not told how to produce acceptable evidence.

## How to fix

- Replace the call at `advanced-systems.ts:1364` with `verifyEcosystemCreditsForYear({...})`, dropping `practiceVerified` entirely; require `evidence` and reject when missing before any state mutation.
- Have `ecosystemEvidenceValid` (`ecosystem-markets.ts:137-148`) cross-check `loggedActions` against `state.operationsLog` and the field's `cropStand`/`practiceFlags` (reusing `evaluateVerificationCheck` from `verification.ts:115` where a check kind fits), so stewardship — not an assertion — gates issuance.
- Add `loggedActions` (as an array of strings) to `TOOL_ARG_KEYS_BY_NAME.verify_ecosystem_credits` in `src/farmbench/tools/input-schema-fallbacks.json` and to `ALL_TOOL_ARG_KEYS`, regenerate the schema, and add a required-alternatives entry in `REQUIRED_TOOL_ARGS` (`registry.ts:250`) so a verification call without evidence fails at the boundary.
- Include `enablingTool: 'file_log_entry'` and the required action codes in the `REJECTED` result data and a notice for `buildObservation`.

## Evidence

Source-verified: `ecosystem-markets.ts:137-148,151-180,186-210`; `advanced-systems.ts:1336-1414`; `registry.ts:234-247,250-294,368-390`; `input-schema-fallbacks.ts:16-107,115-237`; `input-schema-fallbacks.json` (`tools.verify_ecosystem_credits`, `all`); `verification.ts:115`; `registry/scheduler.ts:55,545`. Runtime probe unavailable (environment EIO); see folder README.
