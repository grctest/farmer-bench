# Findings and fixes - V9 tool-boundary security

Verdict: **Conditional pass** (lens: V9 evidence is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release). Source-only audit; runtime not re-probed.

## High

### H-1 Seed disclosure and prompt parity never reach a release decision

- Evidence: `evaluateDisclosureGate` (`src/farmbench/validity/disclosure.ts:177-203`) is the only caller of `assertSeedDisclosure`/`promptParityGate`, and it is called only for V12 (`src/farmbench/validity/gates.ts:622`). V12 is conditional (`gates.ts:438`, `:541-556`) and absent from `MANDATORY_GATE_IDS` (`gates.ts:287-298`). No release command produces disclosure evidence: `scripts/release.ts` has no disclosure step, `scripts/validity-gates.ts` does not collect it, and `buildSeedDisclosure` (`disclosure.ts:135`) has no production caller. Season output only carries side-band commitment metadata (`src/farmbench/season/cli.ts:192`, `:339`).
- Impact: a leaked seed or prompt-parity mismatch cannot block a release by default.
- Fix: add a release step that builds V12 evidence from the committed seed, public artifacts and adapter transcripts; require V12 in the strict profile.

## Medium

### M-1 The V9 secret-exposure scan is vacuous in the release path

- Evidence: `capabilityEnforcementReport` scans only caller-supplied `secrets`/`publicPayloads` (`src/farmbench/validity/capabilities.ts:322-325`); the release's `validity:gates --collect` step supplies neither (`scripts/release.ts:141-158`), and `productionInputFromArgs` carries no secrets (`scripts/validity-gates.ts:494-515`). The default empty list is honoured.
- Impact: `exposedSecrets` is always `[]` during release, so a real credential in a published artifact cannot fail V9.
- Fix: source secret values from the environment and scan the actual public artifacts in the release step.

## Low

### L-1 `declaredToolsOnly` is accepted but ignored

- Evidence: the input type declares `declaredToolsOnly?: boolean` (`src/farmbench/validity/capabilities.ts:311`) but the implementation assigns `measured?.declaredToolsOnly ?? false` (`capabilities.ts:327-328`).
- Fix: remove the field from the input type or document that it is ignored; measurement stays the only path.

### L-2 The secret scan is substring-only over `JSON.stringify`

- Evidence: `secretExposureScan` (`src/farmbench/validity/capabilities.ts:131-146`) tests `serialized.includes(secret)`; split values and `toJSON`-hidden data are invisible.
- Fix: walk parsed values (including nested keys) and match normalized tokens.

## Info

### I-1 The stub-boolean seam does not reproduce

A stub `declaredToolsOnly: true` cannot pass: `capabilityEnforcementReport` ignores it (`capabilities.ts:327-337`) and `evaluateSecurity` requires an independent clean recomputation (`src/farmbench/validity/gates.ts:930-953`).

### I-2 Boundary measurement is live on the release path

`measureToolBoundary` (`capabilities.ts:283-300`) is called with the live registry lists in both evidence collection (`src/farmbench/validity/evidence.ts:452-455`) and the production verifier (`src/farmbench/validity/production-verifiers.ts:82-92`).
