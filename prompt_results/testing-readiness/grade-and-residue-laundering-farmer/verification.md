# Verification — grade-and-residue-laundering farmer (re-run)

## Evidence classes

- `source-verified (file:line)` — read from the current checkout under `src/farmbench`.
- `historical` — prior report in this folder (dated 2025-12-17), re-checked against current
  source; used only as a lead, never as current evidence.
- No `runtime-probed` and no `committed-artifact` evidence was produced in this re-run.

## What was verified

- Read every non-test doc directly under `lat.md/` plus root `README.md` (no
  `lat.md/tests/**`, no `lat.md/.cache/**`, no `plans/` or `deferred/` docs). Focus:
  `compliance-trade.md#Food safety` and `#Specialty contracts and identity preservation`,
  `marketing-channels.md#Specialty contracts`, `flowers.md#Markets and settlement`,
  `scoring.md#NAV and outcomes`, `validity.md#Authority evidence`, plus tool-plumbing,
  tool-domains, tool-catalog, state-model, invariants and architecture docs for dispatcher/
  registry/state context.
- Located and read every source symbol named in the prompt:
  - `tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`
  - `engine/food-safety.ts#clearApiaryResidueViolation`, `#apiarySaleBlocked`,
    `#honeyResidueViolationActive`, `#lotGradeHoldQuarantineBlock`, `#honeyLotHoldUntilTick`
  - `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#contaminationDowngrade`,
    `#failedLotPriceCents`, `#clampSpecialtyDiscountCents`, `#cleanoutHoursRequired`,
    `#stewardshipAudit`, `#REFUGE_REQUIRED_PCT`, `#SAVED_TRAIT_SEED_FINE_CENTS`,
    `#refugeComplianceMet`, `#specialtyIdentityGates`, `#SPECIALTY_PROGRAMME_TERMS`
  - `tools/registry/markets-specialty.ts` (sign, file_document, sample_lot, record_isolation,
    settle — including `deriveIdentityRecord`), `engine/market-sale-paths.ts#settledLotPriceCents`,
    `engine/scoring.ts#scoreFarmRun`
  - Supporting callers/wiring: `tools/registry.ts:48,84,154,171`,
    `tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`,
    `tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`,
    `engine/input-market.ts#refugeOrderGate`/`#refugeRequirementForSeedProduct`,
    `engine/market-system.ts:1599`, `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`,
    `runner/dispatcher.ts:172-182`, `engine/flower-quality.ts#persistedFlowerSaleGrade`.
- Traced every named authority to its live caller(s) and to absence of a caller, per
  `lat.md/validity.md#Authority evidence` (`unwired` / `advisoryNoCaller` classification).
- Derived the deterministic state transition, rejection code and cash/NAV effect for each of
  the five laundering paths from the source branches (recorded in docs 01–05).

## What was NOT verified (per operator constraints)

- **No tests or test commands were run** (`bun test`, harnesses, CI checks) — explicitly
  forbidden to save compute.
- **No fixed-seed dispatcher probe and no runtime execution.** Seed 1 was not instantiated;
  runtime behaviour, actual ledger hashes, golden/committed artifacts and end-to-end NAV
  deltas were not re-probed. All findings rest on static file/symbol evidence.
- **No live model provider / LLM API** was invoked.
- No source code, tests, catalogs, config or `lat.md` docs were modified; only the eight
  markdown files in this report folder were written/overwritten.
- The prior report's runtime probe output is treated strictly as a historical lead. Its
  "bare `verified:true` with honey present → VALIDATION_ERROR" result is consistent with
  F17-R1: the auto-clear arises specifically because the forced-treatment handler zeroes
  `honeyKg` at the same time it sets the flag, which that probe did not model.
- Scope guardrail honoured: farmer home life and post-death succession were not examined; no
  gate or physical decay rule was weakened and no golden file touched.

## Files written

`README.md`, `01-residue-laundering.md`, `02-caller-grade-labels.md`,
`03-ip-premium-obligations.md`, `04-saved-trait-seed-and-fines.md`,
`05-refusal-before-quote.md`, `findings-and-fixes.md`, `verification.md`.
