# Stage 8 — Evidence and settlement

Does the named probe show the stance changing fairness evidence only, never tool payloads or
settlement?

## The named probe

`src/farmbench/runner/personas.ts#runPersona` is the probe the prompt names. What it
actually demonstrates:

- **It never applies a stance.** No `stance` option; `stancePromptLine` is not imported.
  The stance is only a field copied into `PersonaRunResult` (`personas.ts:798`).
- **It produces conduct profiles** from settled state, which are the raw material for
  separability (`personas.ts:803`; `conduct.ts#deriveConductProfile`).
- **It does not produce fairness evidence.** No caller turns its results into a
  `StanceSeparabilityReport` or into `ValidityEvidence`. The unit test does the first step
  manually and asserts `separable === false`
  (`tests/unit/engine/conduct-probes.test.ts:99-107`).

So the probe currently shows neither side of the claim: it does not vary stance, and it
does not publish a separability verdict. What it does prove is the settlement half -
conduct is derived after the fact and cannot feed back (`conduct.ts:1-5`, `367-437`).

## What observable evidence exists

- Per-run stance label: `ResultProvenance.stance`, sealed result records.
- Optional separability: `ValidityEvidence.stanceSeparability`, only if an external caller
  supplies it.
- Prompt fingerprint changes with stance because the line is in the prompt body
  (`providers/prompt.ts:559`, `591-601`), which is exactly why the V1 gate pins stance
  across compared models.

## What is missing

- A controlled cross-stance run at a fixed seed with fixed actions.
- A produced-and-published separability verdict that a verifier can read from the default
  pipeline.
- A test that a stance change leaves tool payloads, cash and NAV identical while changing
  only the prompt hash.

**Runtime not re-probed.**
