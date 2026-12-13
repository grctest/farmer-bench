# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- `stancePromptLine` is a static label→sentence map with a `none` no-op
  (`runner/stance.ts:12-72`); its model-facing caller is `providers/prompt.ts:559`
  reached from `providers/session.ts:620`.
- `ProviderDayOptions.stance` is documented as prompt-only and is not passed to the engine
  or dispatcher (`providers/session.ts:180-181`, `runner/dispatcher.ts:480-483`).
- `ToolInvocationContext` has no stance (`tools/registry-types.ts:45-54`); no tool payload
  can depend on it.
- `runPersona` has no stance parameter and never calls `stancePromptLine`
  (`runner/personas.ts:293-298`, `752-811`).
- `buildStanceSeparabilityReport`/`SEPARABILITY_THRESHOLD_PCT`/`PERSONA_FALSIFICATION_REPORT`
  have no in-repo production caller beyond the `public/ops-runner.ts` re-export
  (`runner/conduct.ts:448`, `506`, `562`).
- The V1 fairness gate passes when the separability report is absent
  (`validity/gates.ts:722-727`) and no in-repo producer supplies it
  (`validity/evidence.ts:95`, `151-153`).
- The shipped persona matrix yields `separable: false`
  (`tests/unit/engine/conduct-probes.test.ts:99-107`).
- `custom` has no guidance input; stance is absent from `FarmState` and the run manifest.

## Not verified

- **Runtime behavior: not re-probed.** No persona, dispatcher, season or provider run was
  executed, and no live model provider was invoked. Claims about separability outcomes are
  taken from the repository's own test expectations and from code structure.
- No fixed-seed 365-day season was played for this lens; settlement invariance is a
  structural argument (stance never reaches state or scoring), not an observed run.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
