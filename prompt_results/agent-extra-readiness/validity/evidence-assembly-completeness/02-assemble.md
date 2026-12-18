# Stage 2 - Assemble

**Question:** call `buildValidityEvidence` with a partial input; are absent sections left
absent rather than defaulted?

## What the docs promise

`lat.md/validity-evidence.md` § *Automated evidence assembly*: "buildValidityEvidence maps
supplied inputs onto the v1-v13 keys ... and simply omits absent sections". A missing
section is rendered as a failing gate, not skipped (`lat.md/validity.md`, intro).

## What the code actually does

- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (evidence.ts:116-185) builds
  each section conditionally. Examples:
  - `v1` only when *both* `committedSeedSetHash` and `models` are defined
    (evidence.ts:120-133);
  - `v2` only when `outcomes` is defined (evidence.ts:134-136);
  - `v8` only when `calibration` is defined, carrying `blockers` only when present
    (evidence.ts:146-155);
  - `v13` only when `coverage` is defined (evidence.ts:157).
- `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (evidence.ts:296-394)
  accepts flat keys or a nested `evidence` object with `v1`-`v13` sections, throws on a
  non-object `vN` section (evidence.ts:299-303), and lets flat keys win (flat spread last,
  evidence.ts:392).
- `src/farmbench/validity/gates.ts#ValidityEvidence` (gates.ts:234-300) makes every
  section optional.

## Live-caller chain

`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (publish-gate.ts:74-79) →
`evidenceFromInput` (publish-gate.ts:172-183) → `normalizeEvidenceInput` →
`buildValidityEvidence`; and `scripts/validity-gates.ts#runCollection`
(validity-gates.ts:666-676) → `collectAutomatedValidityEvidence` (evidence.ts:458-506) →
`buildValidityEvidence`.

## What works

- **I1 (Info):** absence is preserved exactly. A partial input yields a partial object;
  `evaluateValidityGates` then renders every absent V1-V9/V13 as `missing()` with
  `pass: false` (gates.ts:508-575, 1139-1142). No section is defaulted to pass.
- `normalizeEvidenceInput` rejects malformed `vN` sections instead of coercing them.
- A half-supplied `v1` (hash without models) is dropped entirely, which fails closed.

## What is broken or missing for an AI agent

- **M4 (Medium):** `validityEvidenceComplete(..., {requireAllGates:false})`
  (evidence.ts:417-426) is exported publicly. Because `evaluateValidityGates` always
  returns at least ten results, `results.length >= 9` is always true, so the legacy branch
  is exactly `report.publishable` and can report complete while `evidence.v13` is absent
  (when executed coverage lets V13 pass via the verifier). The name still says
  "complete".
- **H3 (High):** `buildValidityEvidence` performs no shape validation for V2/V4/V5. A
  caller can hand it `v5: {ticks: 1460, navCents: 1, viable: true}` and V5 passes with no
  producer or verifier behind it (see `04-completeness-check.md` and H2/H3 in
  `findings-and-fixes.md`).
- `v10` is assembled from `rankedAttemptCount` (evidence.ts:161-163), but
  `evaluatePublicationGate` overwrites it afterwards with a board-less default of 0
  (publish-gate.ts:172-183) - discussed as M7 in `04-completeness-check.md`.

## Fixes

- Remove `requireAllGates` from the public surface (or gate it behind a `legacy` marker
  rejected by publication).
- Validate V2/V4/V5 shapes and require their independent verifiers before they can pass
  (see H2).
- Keep absence-preserving behavior as is - it is correct.

## Verdict

The assembly primitive works exactly as documented. The defects are in what can satisfy
the assembled sections, not in the omission semantics.
