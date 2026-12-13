# Stage 6 - Seed disclosure

Question: are `assertSeedDisclosure` and `promptParityGate` invoked by any release path?

## What works

Both functions exist and are composed by `evaluateDisclosureGate` (`src/farmbench/validity/disclosure.ts:177-203`): when an adapter pair is supplied it calls `assertSeedDisclosureStrict`, then `assertSeedDisclosure` and `promptParityGate`. `evaluateDisclosureGate` is called by V12 (`src/farmbench/validity/gates.ts:622`) when `evidence.disclosure` exists. The season CLI emits seed-commitment side-band metadata (`src/farmbench/season/cli.ts:192`, `:339`) without changing artifacts.

## What is broken

No release command produces disclosure evidence. `V12` is conditional (`gates.ts:438`, `:541-556`) and is not in `MANDATORY_GATE_IDS` (`gates.ts:287-298`); `scripts/validity-gates.ts` never references `disclosure`, `--collect` does not build it, and `scripts/release.ts` has no disclosure step. `assertSeedDisclosure` and `promptParityGate` therefore have no production caller chain into a release decision - only V12 if an operator hand-authors the evidence. A leaked season seed or a prompt-parity mismatch cannot block a release by default. `buildSeedDisclosure` has no caller outside tests.

## Fix

Add a release step that builds disclosure evidence from the committed seed and public artifacts (and the two adapters' transcripts for parity), and make V12 mandatory in the strict release profile at minimum.

Runtime: not re-probed.
