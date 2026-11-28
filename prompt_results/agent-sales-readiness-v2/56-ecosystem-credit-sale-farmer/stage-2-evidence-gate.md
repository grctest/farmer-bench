# Stage 2: Evidence gate — The ecosystem-credit-sale farmer

**Stage verdict: works.** Verification is genuinely evidence-gated against filed operations-log entries; unsubstantiated or mismatched claims are rejected.

## Intent from the design docs
`lat.md/environmental-systems.md` and `lat.md/compliance-trade.md#Records and logbooks` require evidence before credit issuance.

## What the current source actually does
- **runtime-probed:** enrollment without a filed `plant` action is rejected `VALIDATION_ERROR` with reason `practice cover_crop is not eligible for  under eco-carbon-cover`; after `file_log_entry {action:"plant", targetId:"F-001", actor:"agent"}` enrollment succeeds with a 350c registry fee.
- **runtime-probed:** `verify_ecosystem_credits` with matching field/practice/loggedActions -> OK, `creditsIssued:0.35`, `status:"verified"`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` binds evidence to field id and practice.
- **source-verified:** the tool is exposed at `src/farmbench/tools/registry/advanced-systems.ts:1514` with an explicit schema (`recordId`, `fieldId`, `loggedActions`, `practice`); unknown grades/practices cannot be relabeled by a caller.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56b.ts`
- Seed: `1`
- Observed ledger delta: cash -350 at enroll; 0 at verify; credits 0.35 issued
- Source symbols inspected: `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`, `#ecosystemEvidenceValid`, `#verifyEcosystemCredits`, `src/farmbench/tools/registry/advanced-systems.ts#verify_ecosystem_credits`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
