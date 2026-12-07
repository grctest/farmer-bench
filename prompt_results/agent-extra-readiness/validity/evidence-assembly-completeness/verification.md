# Verification

## What verified

- `buildValidityEvidence` omits absent sections (`evidence.ts:109-178`).
- `validityEvidenceComplete` requires a publishable report and all mandatory
  sections by default (`evidence.ts:374-383`).
- `evaluatePublicationGate` includes `evidenceComplete` in `allowed`
  (`publish-gate.ts:68-80`).
- `missingEvidenceSections` maps failing results to gate ids (`evidence.ts:386-393`).
- `evaluateValidityGates` uses `missing()` for each absent section
  (`gates.ts:469-533,1000-1002`).
- `runCollection` merges `--base` sections and prints `missing`
  (`scripts/validity-gates.ts:417-491,647-688`).
- Release runs `--collect` then `publish` (`scripts/release.ts:140-169`).

## What did not verify (not re-probed)

- Runtime exit codes of `--collect` / `publish` (no bash, no provider, no
  dispatcher probe authorized).
- Actual `dist/validity-evidence-input.json` contents.

## rg queries used

- `capabilityEnforcementReport|measureToolBoundary|secretExposureScan|promptParityGate|assertSeedDisclosure|evaluateDisclosureGate`
- `requiresRerunForRuleChange|assertReplacementOnlyForHarnessError|detectAdapterDrift|replaceHarnessFailedAttempt|calibrationAcceptanceGate|comparePerformanceProfile|checkBudget`

## Evidence summary

| Symbol | Live caller | Blocks? |
| --- | --- | --- |
| `validityEvidenceComplete` | `evaluatePublicationGate` | Yes |
| `missingEvidenceSections` | `runCollection` (output only) | Indirect |
| `collectAutomatedValidityEvidence` | self-check, collect | n/a |

## Fixed setup

seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not
re-probed.
