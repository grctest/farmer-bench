# Findings and fixes - reference-year honesty

## High

### H1. Full `reference:check` fails on README prose that no longer exists

- Where: `scripts/check-reference-year.ts:240-257` requires `README.md` to
  contain `seeds 1-3: <profits> cents`; root `README.md` has no such line
  (source-verified by grep).
- Effect: `reference-check` exits 1 and blocks `dist/release.json` even when all
  hashes and NAVs match.
- Fix: either restore the published profit line in `README.md` (the reason it is
  asserted is that prose must not drift from the artifact) or remove the README
  entry from `proseSources` and keep the `lat.md/validity-evidence.md` assertion.

### H2. V5 reference evidence is never produced from the reference year

- Where: `src/farmbench/validity/gates.ts#evaluateReference` (gates.ts:908-921)
  consumes `ReferencePolicyEvidence`; the only producer is the operator `--base`
  file. `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence`
  returns `gate: null` and is not wired into collection.
- Effect: V5 passes from asserted `{ticks, navCents, viable}`.
- Fix: add a collector that reads the committed artifact plus a fresh
  `computeReferenceAttempts()` and returns `{ticks: years*1460, navCents,
  viable}`; require it in `collectAutomatedValidityEvidence` (or via a
  `verifyReferencePolicy` hook).

## Medium

### M1. Reference artifact is read without schema validation

- Where: `scripts/reference-year-common.ts#readReferenceArtifact`
  (reference-year-common.ts:62-68).
- Fix: define a TypeBox schema for the artifact (kind, years, attempts rows,
  bands, scenarios, lenses) and validate with the shared Ajv instance before
  use; reject duplicate attempt seeds.

### M2. Drift checker duplicates the reference loop in partial mode

- Where: `boundedReferenceAttempts` (check-reference-year.ts:52-77) vs
  `computeReferenceAttempts` (reference-year-common.ts:22-59).
- Fix: parameterise `computeReferenceAttempts(limit?)` and delete the copy, so
  a new recorded field cannot be compared in one path and forgotten in the
  other.

### M3. Reference drift is not a validity gate

- Where: `scripts/release.ts:183` runs `reference:check`, but
  `src/farmbench/validity/gates.ts` has no reference-year id beyond the
  self-attested V5.
- Fix: feed the drift verdict into V5 evidence (stage 7 fix) so `farmbench
  publish` sees it, not only `bun run release`.

## Not reproduced

The suspected "compares only the `profitable` boolean" seam: numeric NAV,
profit, harvested-lot and hash comparisons are present
(check-reference-year.ts:186-229).
