# 04 — Completeness check

Does `validityEvidenceComplete` require both all mandatory sections and all passing?

## Implementation (`source-verified`)

`src/farmbench/validity/evidence.ts#validityEvidenceComplete` (line 430):

```ts
const report = validityReleaseReport(evidence, verifiers);
if (!report.publishable) return false;
if (!requireAllGates) return report.results.length >= 9;
return missingMandatoryGateIds(presentGateIds(evidence)).length === 0;
```

- `validityReleaseReport` (`src/farmbench/validity/gates.ts:702`) sets `publishable` only when `results.every(pass)` **and** `isStrictReleaseProfile(passedIds)` — i.e. all 13 gate ids V1–V13 must be present and passing.
- `presentGateIds` (line 410) maps sections to ids and filters `STRICT_RELEASE_GATE_IDS`. `missingMandatoryGateIds` (line 538) filters `MANDATORY_GATE_IDS` (V1–V9 + V13, line 378).
- Therefore `validityEvidenceComplete` is strictly stronger than "mandatory present": it requires all 13, including conditional V10–V12, to pass.

## Live callers (`source-verified`)

- `validityEvidenceComplete` is called by exactly one production site: `src/farmbench/validity/publish-gate.ts:130`, with the verifiers from `createProductionVerifiers`. It feeds `allowed` (line 198) and the `evidenceComplete` field.
- `scripts/validity-gates.ts#runCollection` does **not** call it. It re-derives `publishable` itself (`scripts/validity-gates.ts:707-712`): `report.publishable && verifiersSatisfied && performanceParity.pass && performance.pass`. The two paths can drift (e.g. performance parity blocks collection but is not a publication-gate condition).
- `missingMandatoryGateIds` is also used by `src/_elysia/app/src/validity-summary.ts#buildEvidenceCompleteness` for the dashboard checklist.

## Probes (`runtime-probed`)

```
partial evidence (v2 only):            validityEvidenceComplete = false
automated evidence, no verifiers:      false
automated evidence, real verifiers:    false (missing V1–V5/V8/V13/V11)
near-complete (all gates except V12):  publishable=false, validityEvidenceComplete=false
```

## Gaps

1. **The documented legacy branch is dead.** `lat.md/validity-evidence.md` says `requireAllGates: false` restores the legacy nine-result check. Because the function returns early on `!report.publishable` (which already requires the strict 13-gate profile), the `requireAllGates === false` branch can never change a result. Probe: `validityEvidenceComplete(partial, { requireAllGates: false }) === false`.
2. **Two policy implementations.** `runCollection` computes its own `publishable` (adding performance parity/suite and `verifiersSatisfied`), while `evaluatePublicationGate` uses `validityEvidenceComplete`. The collection verdict can be red for a reason the publication gate does not encode and vice versa.
3. **No agent surface calls it.** The only in-season view is `get_validity_status`, which does not report completeness.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: fail-closed and correct in direction; the legacy option is dead and the two paths implement one policy twice.
