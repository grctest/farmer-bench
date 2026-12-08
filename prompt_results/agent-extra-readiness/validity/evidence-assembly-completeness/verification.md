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

## Enhancement pass

Re-verified against current source (no runtime, no provider, no dispatcher probe;
`bun test`, the harness and the lat CLI were not run):

- `validityEvidenceComplete` (`src/farmbench/validity/evidence.ts:374-383`),
  `missingEvidenceSections` (`:386-393`),
  `collectAutomatedValidityEvidence` (`:414-462`) and the `security: base.security ?? ...`
  merge (`:453-460`) are at their cited locations.
- `MANDATORY_GATE_IDS` is ten ids (`src/farmbench/validity/gates.ts:287-298`);
  `STRICT_RELEASE_GATE_IDS` is thirteen (`:301-315`); `missingMandatoryGateIds`
  at `:432-436`.
- `runCollection` merges `--base` (`scripts/validity-gates.ts:576-589`,
  `normalizeEvidenceBase` at `:417-491`), computes `publishable` at `:667-668`
  and exits on it at `:688`; `missing` is only serialized at `:679`.
- `evaluatePublicationGate` consumes `validityEvidenceComplete` in `allowed`
  (`src/farmbench/validity/publish-gate.ts:68-80`).
- Release wiring: `scripts/release.ts:140-169` (collect then publish),
  `:298-312` (flatten + release-evidence guard), `:452-467` (release.json only
  when the collection is publishable).

Could not verify: runtime exit codes of `--collect`/`publish`, and the actual
contents of `dist/validity-evidence-input.json` / the collection artifact.

Queries used (grep/read): `validityEvidenceComplete|missingEvidenceSections|collectAutomatedValidityEvidence`,
`MANDATORY_GATE_IDS|STRICT_RELEASE_GATE_IDS|missingMandatoryGateIds|RELEASE_GATE_IDS`,
`requireAllGates`, `coveragePass`, plus reads of `evidence.ts`, `gates.ts`,
`publish-gate.ts`, `scripts/validity-gates.ts` and `scripts/release.ts`.

Evidence-class summary: every enhancement claim is source-verified; nothing was
runtime-probed or committed-artifact checked. Dispositions: 2 confirmed,
1 corrected (F15-3), 0 invalidated, 2 new (NEW-01 Medium, NEW-02 Low).
