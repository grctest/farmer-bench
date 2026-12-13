# Stage 3 - Automated collection

Question: run `collectAutomatedValidityEvidence`; which sections are generated and which stay opt-in?

## What works

`collectAutomatedValidityEvidence` (`src/farmbench/validity/evidence.ts:414-465`) always measures the tool boundary from `providerVisibleTools()`/`exportToolSchemas()` and fills V6 (`collectExploitSuiteEvidence`), V7 (`collectDominanceEvidence`), V9 (`capabilityEnforcementReport`) and V13 (`collectCoverageEvidence`) unless a caller already supplied them (`evidence.ts:448-455`). V1-V5 and V8 remain opt-in, as the docs say (`lat.md/validity-evidence.md:71`). With `collectDeterministicChecks: false` it returns only the supplied base (`evidence.ts:440-441`), and the missing deterministic gates then fail closed downstream.

## What is broken

The "unless supplied" fallbacks (`base.exploits ?? ...`, `base.dominance ?? ...`, `base.coverage ?? ...`, `base.security ?? ...`) let a `--base` file substitute for live collection. For V6/V9/V13 the production verifiers recompute and compare, so a substituted value cannot pass undetected. For V7 there is no verifier (`src/farmbench/validity/gates.ts:516-520` calls `evaluateDominance` with no recomputation), so a base-supplied dominance object is trusted.

## Fix

Always recompute V7 in collection (ignore `base.dominance`) or add a `verifyDominance` production verifier.

Runtime: not re-probed.
