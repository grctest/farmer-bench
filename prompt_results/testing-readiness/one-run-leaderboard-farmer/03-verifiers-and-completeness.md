# Missing verifiers and evidence completeness

## Scope

An absent verifier must produce `publishable: false` with the failing gate named, and the published evidence must match the recomputed gates.

## Documented contract

- `lat.md/validity.md#Independent verifiers`: "Gates accept verifiers so published evidence is recomputed, not trusted; V1, V3, V9 and V13 fail closed without them." "With no verifier every archive fails, regardless of its own flags." "All hooks are optional in the input type so unit tests can exercise gates without I/O; the release path supplies them from `productionVerifiersSatisfied`."
- `lat.md/validity.md#Publication and validity`: "`validityReleaseReport` requires verifiers, and missing or null verifier results fail V1/V3 closed".
- `lat.md/validity-evidence.md#Automated evidence assembly`: "`validityEvidenceComplete` therefore requires a publishable report with every mandatory gate id present by default; an explicit `requireAllGates: false` restores the legacy nine-result check, and `missingEvidenceSections` names every failing gate id."
- `lat.md/validity.md#Publication gates`: every `ValidityGateResult` carries its own `evidence` string, so a no-publish decision names the failing gate and observed numbers.

## Source verification

- `src/farmbench/validity/gates.ts:153-173` — `ValidityVerifiers` hooks are optional; each gate consumes `undefined` as "verifier missing".
- `src/farmbench/validity/gates.ts:941-947` — V1 evidence string reports `verifier missing` and `commitmentVerified=false` / `rulesBound=false` / `scoringBound=false`.
- `src/farmbench/validity/gates.ts:1301-1320` — `evaluateSecurity` requires `clean(security) && verified` and reports `verified=false (verifier missing)`.
- `src/farmbench/validity/gates.ts:1081-1101` — `evaluateExploits` requires a recomputed matching suite.
- `src/farmbench/validity/gates.ts:566-717` — `evaluateValidityGates` emits all mandatory gates even when the section is absent (`missing()` = `pass:false, evidence:'required evidence was not supplied'`); `validityReleaseReport` sets `publishable` = all pass && strict V1–V13 profile.
- `src/farmbench/validity/capabilities.ts:307-346` — `capabilityEnforcementReport` requires both `declaredTools` and `exposedTools` arrays to measure the boundary (`measured`), else falls back to `declaredToolsOnly=false`; `pass` requires `declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0`.
- `src/farmbench/validity/evidence.ts:430-438` — `validityEvidenceComplete` calls `validityReleaseReport` and requires `report.publishable` plus zero `missingMandatoryGateIds`.

## Runtime probes

| Probe | Result |
|---|---|
| `validityReleaseReport({}, {})` | `publishable: false`; results contain V1–V9, V13 all `pass:false` with `required evidence was not supplied` |
| V1 with no verifiers | `pass:false`, evidence `commitmentVerified=false (verifier missing)` |
| V10 with no verifier | `pass:false`, evidence `recomputed=verifier missing` |
| `capabilityEnforcementReport({})` | `declaredToolsOnly:false`, `pass:false` |
| `capabilityEnforcementReport({ declaredTools: 533, exposedTools: undefined })` | `declaredToolsOnly:false`, `pass:false` |
| `capabilityEnforcementReport({ declaredTools: 533 names, exposedTools: 533 names })` | `declaredToolsOnly:true`, `pass:true` |
| `validityEvidenceComplete({}, {})` | `false` |

Missing verifiers fail closed and the failing gate id is named in both `report.results` and `PublicationGateResult.reason` (e.g. `publish refused: gates failed: V1,…,V10,V11`).

## Evidence-parity divergences recorded

- **F3**: `evaluatePublicationGate` hardcodes `v10.rankedAttemptCount` from the evidence JSON (`input.rankedAttemptCount ?? 0`) instead of the board-derived count, so a valid board and the gate evidence disagree when the field is omitted (`src/farmbench/validity/publish-gate.ts:293-302`).
- **F5**: `validityEvidenceComplete(..., { requireAllGates: false })` is unreachable: `validityReleaseReport` already requires the strict 13-gate profile for `publishable`, so the "legacy nine-result check" documented in `lat.md/validity-evidence.md#Automated evidence assembly` no longer exists (`src/farmbench/validity/evidence.ts:430-438`).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: fail-closed verifier behaviour verified; F3 and F5 recorded

