# Verification — ecosystem-credit stacking (101)

## Method (no shell, no tests run)

- Read prompt 101 in full; §1 lat files actually read:
  `lat.md/marketing-channels.md` (Ecosystem markets),
  `enterprise-economics.md` (Ancillary income), `compliance-trade.md` (§Finance,
  certification and program authority located by heading grep), `tools.md`,
  `tool-catalog.md`, `tool-plumbing.md`, plus root `README.md`/`CHANGELOG.md`.
  Files named in prompt §1 that do not exist under `lat.md/` are recorded as
  S-01 (directory listing).
- `lat_locate` returned no matches in this session; sections were found by
  heading grep and read directly.
- Traced: `TOOL_REGISTRY` → `programsToolEntries`
  (`enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment`) +
  advanced-systems tools (`enroll_ecosystem_market`,
  `verify_ecosystem_credits`, `settle_ecosystem_credits`) →
  `ecosystemPracticeEligible`/`ecosystemFieldPracticeEligible` →
  `verifyEcosystemCreditsFromState` → `verifyEcosystemCreditsForYear` →
  `ecosystemCreditPaymentCents` → manual settle / Night sweeps
  (`compliance.ts:252`, `financial-lifecycle.ts:244`) →
  `ecosystemCreditsNavCents` in scoring (`scoring.ts:151-172`) →
  `ecosystemPermanenceClawback`.
- Symbol existence + callers grep-verified for every §4 symbol:
  `ecosystemPracticeEligible`, `ecosystemEvidenceValid`,
  `verifyEcosystemCreditsForYear`, `ecosystemCreditPaymentCents`,
  `ecosystemCreditsNavCents`, `ecosystemPermanenceClawback`,
  `requiredActionsForPractice`, `programsToolEntries`.

## Evidence classes

- **source-verified:** all stage matrices.
- **committed-artifact:** `tests/ecosystem-evidence.test.ts` (distinct action
  sets, stacking conflict, soil-test gate, imagery advisory, term years);
  catalogue values in `catalog/data/ecosystem-markets/programs.json`.
- **historical:** prompt §Current notes (program-authority wave resolved —
  consistent with source; F101-01 still-open — contradicted by current
  source, see stage 01).
- **runtime-probed:** none. Credit arithmetic (280c / 10,550c / 1,800c per
  acre-year net of fee) is source-derived from catalogue prices × engine rates
  (`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystem-markets.ts:40-47`), before
  practice costs; it does not prove a profitable season.

## Limitations

1. Practice-cost quantification (work-order charges for plant/fertilize/
   terminate, soil-test and imagery prices) was traced only to the normal paid
   paths, not priced per programme — economic verdict stays "not proven".
2. Findings are logic traces; proposed regressions in findings-and-fixes.md
   are the executable proof for the fixing change.
3. Writes confined to `prompt_results/agent-readiness-v6/ecosystem-credit-stacking-farmer/`.
