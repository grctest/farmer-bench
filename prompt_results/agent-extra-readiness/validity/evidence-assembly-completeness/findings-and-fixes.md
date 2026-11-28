# Findings and fixes — evidence-assembly-completeness farmer

Severity-ranked against current source; all probes run 2026-11-28.

## E15-F1 — HIGH — Release uses `--self-check`, which can never assemble a complete bundle
**Finding.** `scripts/release.ts#RELEASE_COMMANDS:101-112` calls `--self-check --baseline committed`; `scripts/validity-gates.ts#runSelfCheck:280-285` calls `collectAutomatedValidityEvidence()` with no external sections, so V1–V5/V8 are always absent (`evidence` keys `v6,v7,v9`). `release.publishable=false` in every probe. The real completeness gate lives in `publish-gate.ts#evaluatePublicationGate`, which `RELEASE_COMMANDS` never invokes.
**Evidence.** runtime-probed `--self-check --pretty` and `--self-check --baseline committed --pretty`.
**Impact.** A genuine evidence-completeness regression cannot be distinguished from the permanently red self-check state on the release path.
**Fix.** Change the release step to `--collect --base <external-evidence.json> --out <artifact>` and fail when `validityEvidenceComplete(evidence, verifiers)` is false; add a `validity publish --evidence …` step that exercises `evaluatePublicationGate`.
**Regressions.** + complete external V1–V5/V8 → collection exit 0, publish allowed. − omit V3 → `missing` includes V3 and exit 1.

## E15-F2 — MEDIUM — `missingEvidenceSections` reports failing sections, not absent ones
**Finding.** `evidence.ts#missingEvidenceSections:99-106` maps `report.results.filter(r => !r.pass).id`. A present-but-invalid section (e.g. `v2.outcomes=[]`) is reported as "missing". `lat.md/validity-evidence.md:53` says it "names every failing gate id" — code and the prompt's "missing-section report" wording disagree.
**Evidence.** runtime-probed: base `{"v4":{...},"v8":{metrics:[...]}}` → `missing ["V1","V2","V3","V5"]`; with only v6 → `missing` includes V8 even though v8 was supplied but invalid in other probes.
**Fix.** Rename to `failingEvidenceSections`, or split into `absentSections` (section key undefined) and `invalidSections` (present but gate failed); update the docs.
**Regressions.** + absent V8 → absent includes V8. − V8 present with `withinBand:false` → invalid includes V8, absent does not.

## E15-F3 — MEDIUM — `collectDeterministicChecks:false` skip is silent
**Finding.** `evidence.ts#collectAutomatedValidityEvidence:126-132` returns `buildValidityEvidence(base)` with no marker when the deterministic collector is skipped; V6/V7/V9 then surface as generic "required evidence was not supplied" (`gates.ts#missing:533-535`).
**Evidence.** runtime-probed `collectAutomatedValidityEvidence({collectDeterministicChecks:false})` → `Object.keys = []`, no `skippedSections` field.
**Fix.** Emit `skippedSections: ['v6','v7','v9']` on the collector result and preserve it through `--collect`.
**Regressions.** + skip flag with external V6/V7/V9 → no missing gates. − skip flag without them → skip recorded and gates fail closed.

## E15-F4 — MEDIUM — `--collect` emits `missing` but derives publication from a different expression
**Finding.** `runCollection:583-597` computes `publishable = report.publishable && verifiersSatisfied && performanceParity.pass` and emits `missing: missingEvidenceSections(...)`, but never calls `validityEvidenceComplete` and emits no `complete` field. Only `publish-gate.ts` uses the completeness helper.
**Fix.** Call `validityEvidenceComplete(evidence, production.verifiers)` in `runCollection` and `runSelfCheck`, emit `complete`, and include it in `publishable`.
**Regressions.** + all nine sections present and passing → `complete:true`. − remove V8 → `complete:false`, exit 1.

## E15-F5 — LOW — No agent-facing evidence-completeness tool
**Finding.** `src/farmbench/public/ops-validity.ts:14-21` exports the helpers to library consumers, but no dispatcher tool or observation field exposes `{evidence, complete, missingSections}` to an agent playing the season. `buildObservation` has no evidence-completeness section.
**Fix.** Add a read-only `get_validity_evidence_status` tool and an observation field naming missing sections and their enabling tools.
**Regressions.** + seeded full bundle → `complete:true`. − partial bundle → named missing gates.

## Now-fixed (stale findings removed)
- **Stale F1 "completeness helpers have no production caller" — FIXED** at `publish-gate.ts:51-65`.
- **Stale F2 "`--collect --base` silently drops already-shaped evidence" — FIXED** at `validity-gates.ts#normalizeEvidenceBase:333-407`; probe showed `v4`/`v8` sections present after `--base`.
- **Stale F5 "publication gate bypasses completeness" — FIXED** (`evidenceComplete` is part of `allowed`).
