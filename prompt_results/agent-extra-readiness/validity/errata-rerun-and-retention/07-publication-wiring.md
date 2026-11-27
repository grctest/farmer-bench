# Stage 7 — Publication wiring

Intent: does any release path refuse stale evidence after a rule change or a bad replacement?

## Source trace (source-verified)

- `scripts/release.ts#RELEASE_COMMANDS:30-55`: metadata, security, types, lint, arch, catalog, `validity-gates --self-check --baseline committed`, golden, cli-help, smoke. No errata/drift/retention command.
- `scripts/validity-gates.ts#runCollection:292-395`: builds V1–V9 evidence from exploits/dominance/security/archives/calibration; no drift or rerun field; `runSelfCheck:178-244` likewise.
- `gates.ts#ValidityEvidence:151-166` and `#ValidityGateId:17-27`: no field/gate for rule-change drift, errata status or replacement policy. V1 compares `rulesHash` **between models in the same evidence bundle** (`evaluateFairness:283-296`), not against a committed rules hash across seasons, so a whole-bundle rule change passes V1.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:26-65`: builds evidence + board rank count only.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Release ignores rule changes | source-verified | `RELEASE_COMMANDS` grep: no `errata`, `drift`, `retention`. |
| V1 cannot detect whole-bundle drift | source-verified | `evaluateFairness` compares models to `models[0]`, not to a committed rules hash. |

## Verdict
**No publication path refuses stale evidence after a rule change or a bad replacement.** The suspected dead/advisory seam is confirmed.

## Fix
Add an `errata/drift/retention` step to `RELEASE_COMMANDS`; extend `ValidityEvidence` with `v12?: {driftRequiresNewEntry:boolean; rerunRequired:boolean; replacementPolicyOk:boolean}` and a `V12` gate that fails closed on any true violation.

**Regression scenarios.** Positive: hashes match committed, no errata, no replacements → V12 pass. Negative: bump `rulesHash` in a manifest → V12 fail, release blocked.
