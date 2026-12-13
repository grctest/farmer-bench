# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- `applyPromptPerturbation` is a pure string transform (`runner/perturbation.ts:206-236`)
  called from `providers/prompt.ts:665`.
- `perturbedToolList` is applied to the available-tools line and native tool schemas
  (`providers/prompt.ts:1076`) but not to the cheat-sheet or observation hints
  (`providers/prompt.ts:945-990`).
- `translatePerturbedCall` runs before dispatch in the provider loop
  (`providers/session.ts:959-961`) and the play surface (`runner/play.ts:224`); no scripted
  path translates calls (`runner/dispatcher-scripted.ts:64-96`, `cli/commands/run.ts:292-307`).
- `unitsHint: true` is never passed (source scan of `src` and `tests`).
- `verifyProfileParity` has no implementation in `validity/production-verifiers.ts` and no
  evidence producer; `requireProfileParity` is never set (`validity/gates.ts:124`, `548`, `617`).
- Perturbation is not read by handlers, engine systems or scoring
  (`tools/registry-types.ts:45-54`; source scan of `engine/`).
- Run provenance is stored under a non-enumerable key so canonical hashes stay stable
  (`runner/run-provenance.ts:76`, `137-154`).

## Not verified

- **Runtime behavior: not re-probed.** The prompt's `run --seed 1 --perturbation
  baseline|renamed` probe was not executed (batch rules forbid runtime probes and the full
  check chain), and no model provider was invoked. Statements about what the probe would
  show are derived from the CLI and dispatcher source paths above.
- No 365-day season was played; settlement invariance is a structural argument (no
  perturbation input in state/scoring), not an observed run.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
