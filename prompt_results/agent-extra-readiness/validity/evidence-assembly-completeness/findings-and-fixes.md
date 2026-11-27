# Findings and fixes — evidence-assembly-completeness farmer

Severity-ranked; each finding cites a live-caller chain or a probe actually run.

---

## F1 — HIGH — Completeness helpers have no production caller

**Finding.** `src/farmbench/validity/evidence.ts#validityEvidenceComplete:81-87` and `#missingEvidenceSections:90-97` are exported by `src/farmbench/public/ops-validity.ts:12,14` but never called by `src/` logic or `scripts/`. `scripts/validity-gates.ts#runCollection:383-385` re-derives `missing` from `report.results`; `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:26-65` calls only `validityReleaseReport`.

**Evidence (chain).** Repo grep for both symbols: definition + public re-export only.

**Impact.** The documented completeness contract is advisory library code; no release/publication decision is expressed in terms of it.

**Fix.** Call both in `runCollection`, `runSelfCheck`, and `evaluatePublicationGate`; add `complete`/`missingSections` fields to the emitted JSON and `PublicationGateResult`.

**Regression scenarios.** Positive: full in-band evidence + verifiers → `complete=true`, no missing sections. Negative: remove V8 → `complete=false`, `missingSections` includes V8, publication blocked.

---

## F2 — HIGH — `--collect --base` silently drops already-shaped evidence

**Finding.** `scripts/validity-gates.ts#runCollection:296-310,364-369` casts the `--base` JSON to `ValidityEvidenceInput`, but `collectAutomatedValidityEvidence`/`buildValidityEvidence` read only flat keys (`evidence.ts:29-45,49-78`). A base file containing `v1`..`v10` keys is ignored.

**Evidence (probe).** `{"v2":{"outcomes":[]}}` → `evidenceKeys=["v6","v7","v9"]`; `{"outcomes":[]}` → `evidenceKeys=["v2","v6","v7","v9"]`. Both exit 1.

**Impact.** An operator who supplies a previously assembled evidence bundle gets all its sections dropped and a misleading "missing evidence" result; externally supplied sections cannot mask gaps as intended by `lat.md/validity-evidence.md:63-65`.

**Fix.** Normalize the base in `runCollection`: if top-level keys match `/^v\d+$/`, map them to input fields (or pass them through to `evaluateValidityGates` directly); reject unknown keys with a clear error.

**Regression scenarios.** Positive: `--base` with `{"golden":{...}}` → `v4` present. Negative: `--base` with `{"v4":{...}}` → either accepted via normalization or rejected with explicit error, never silently ignored.

---

## F3 — MEDIUM — Release uses `--self-check`, which can never produce a complete bundle

**Finding.** `scripts/release.ts#RELEASE_COMMANDS:37-48` runs `--self-check --baseline committed`; `scripts/validity-gates.ts#runSelfCheck:209` calls `collectAutomatedValidityEvidence()` with no external sections, so V1–V5/V8 are always absent and `release.publishable=false`.

**Evidence (probe).** `--self-check --baseline committed` → exit 1, `release.publishable=false`, gate evidence "required evidence was not supplied" for V1–V5/V8.

**Impact.** The release step is permanently red; a genuine evidence-completeness regression cannot be distinguished from the baseline state.

**Fix.** Change the release step to `--collect --base <required external evidence file>` with `--out`, and fail when `validityEvidenceComplete` is false. Keep `--self-check` as a fast diagnostic, not a release gate.

**Regression scenarios.** Positive: complete external evidence → `--collect` exit 0 and release proceeds. Negative: omit V3 archive evidence → `missing` includes V3 and release blocks.

---

## F4 — MEDIUM — `missingEvidenceSections` name overstates what it returns

**Finding.** The helper returns *failing* gate ids, not only absent ones (`evidence.ts:94-96`). A present-but-invalid V2 (empty outcomes) appears in `missing` even though the section exists.

**Evidence (probe).** Auto evidence has `v2` absent → missing V2; base `{"outcomes":[]}` has `v2` present → V2 still in missing.

**Impact.** An agent reading `missing` may try to "supply" a section that is already supplied but invalid.

**Fix.** Rename to `failingEvidenceSections` or split into `absentSections` and `invalidSections`; update `lat.md/validity-evidence.md:53`.

**Regression scenarios.** Positive: absent V8 → `absentSections` includes V8. Negative: V8 present with `withinBand:false` and no waiver → `invalidSections` includes V8, absent does not.

---

## F5 — MEDIUM — Publication gate bypasses completeness entirely

**Finding.** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:40-49` builds evidence from external JSON and decides `allowed = report.publishable && verifiersSatisfied`; it never checks `validityEvidenceComplete`, so a bundle that happens to pass all emitted gates but omits optional V10 is allowed (and a bundle missing base gates fails only through `missing()`).

**Evidence (chain).** `publish-gate.ts:72-75` adds v10 only when `--board` supplied; no completeness call.

**Impact.** Two publication paths (`validity-gates` and `publish-gate`) apply different completeness semantics.

**Fix.** Add a shared `assertPublishableEvidence(evidence, verifiers)` that calls both helpers, used by both paths.

**Regression scenarios.** Positive: all 9 sections pass, no board → allowed. Negative: supply a board with one ranked attempt → V10 fails → blocked.

---

## F6 — MEDIUM — No agent-facing collection tool

**Finding.** `collectAutomatedValidityEvidence` is reachable only from scripts; the dispatcher/tool registry exposes no `collect_validity_evidence` action, and `buildObservation` has no evidence-completeness field.

**Evidence (chain).** Grep over `src/farmbench/tools/**` finds no evidence helper imports; public facet exports are library-only.

**Impact.** An agent playing the season cannot assemble or inspect its own evidence bundle through the public tool surface mandated by the persona.

**Fix.** Add a read-only tool that returns `{evidence, complete, missingSections}` and an observation field naming missing sections with the enabling tool for each.

**Regression scenarios.** Positive: tool returns complete=true for a seeded full bundle. Negative: tool returns missingSections for a partial one.

---

## F7 — LOW — Skipped deterministic checks are silent

**Finding.** `evidence.ts#collectAutomatedValidityEvidence:117-123` accepts `collectDeterministicChecks:false` and returns `buildValidityEvidence(base)` with no marker that V6/V7/V9 were skipped; they then appear as generic "required evidence was not supplied".

**Evidence (chain).** `:123` branch; `evaluateValidityGates:222-239` calls `missing()`.

**Impact.** A deliberate skip is indistinguishable from an accidentally absent artifact.

**Fix.** Emit `skippedSections: ['v6','v7','v9']` in the collector output and preserve it through `--collect`, so the agent can distinguish opt-out from gap.

**Regression scenarios.** Positive: skip flag with explicit external V6/V7/V9 → no missing gates. Negative: skip flag without them → `skippedSections` recorded, gates fail closed.
