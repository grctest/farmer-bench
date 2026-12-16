# Findings and fixes - evidence assembly completeness

## High

### H1. Collection and publish use different completeness policies

- Where: `scripts/validity-gates.ts#runCollection` (684-685) uses
  `report.publishable && verifiersSatisfied && performanceParity.pass`, while
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  (publish-gate.ts:69-81) also requires `validityEvidenceComplete` and always
  injects V10 (151-162).
- Why it matters: the collection artifact can record `publishable: true` for a
  bundle that the very next release step refuses (no V10/v10 section), so the
  release record and the publish verdict disagree.
- Fix: call `validityEvidenceComplete` in `runCollection` (with the same
  verifiers) and include V10 in the collection evidence (require `--board` or a
  v10 section in the base, or drop the default-to-zero injection).

### H2. The strict publication profile is unreachable

- Where: `evaluatePublicationGate(args, env, profile = 'default')`
  (publish-gate.ts:48-52), called with two args at `src/farmbench/cli.ts:278`;
  no `--strict` parsing in `scripts/validity-gates.ts`.
- Why it matters: `STRICT_RELEASE_GATE_IDS` and `isStrictReleaseProfile`
  (gates.ts:334-355) exist, are documented and tested, but no operator can use
  them.
- Fix: parse `--strict` in the CLI/validity script and pass `'strict'`.

## Medium

### M1. `--base` can substitute for live V6/V7/V9/V13 collection

- Where: `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (evidence.ts:490-505) prefers `base.*` over the live collectors.
- Mitigation: V6/V7/V9/V13 all have verifiers that recompute, so a false
  supplied section fails (V9 compares only cleanliness, not equality).
- Fix: always run the live collectors for release and compare, using the base
  only for sections with no live producer (V1-V5/V8).

### M2. `--base` rejects v11/v12 though `normalizeEvidenceInput` accepts them

- Where: `scripts/validity-gates.ts#normalizeEvidenceBase` sectionIds
  (458-469) vs `src/farmbench/validity/evidence.ts#normalizeEvidenceInput`
  (304-307, 372-376).
- Fix: add `v11`/`v12` to the base whitelist (mapping to nightly/disclosure) so
  a nightly artifact can be fed from base.

### M3. Legacy completeness mode is public

- Where: `validityEvidenceComplete(..., {requireAllGates:false})`
  (evidence.ts:417-425).
- Fix: keep it test-only (do not export through the ops barrel) or require an
  explicit `legacy: true` marker that publication rejects.

## Low

### L1. No tool lists mandatory gate ids in-game

- Where: `MANDATORY_GATE_IDS` is module-private (gates.ts:319).
- Fix: export it on the validity facet so agent-facing docs/status can show the
  requirement.
