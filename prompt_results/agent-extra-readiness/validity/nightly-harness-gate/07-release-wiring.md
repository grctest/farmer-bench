# Stage 7 — Release wiring

Does `scripts/release.ts#runReleaseWorkflow` actually run the nightly gate, or only check a script exists?

**Source-verified [S].** `scripts/release.ts#RELEASE_COMMANDS:30-55` lists ten steps; the validity step is `bun run validity:gates -- --self-check --baseline committed` (`:37-48`). There is **no** `--nightly` step and no step that reads a nightly artifact. `#writeReleaseJson:129-141` writes `checks: [{name, exitCode}]` only — no `nightly_gate` entry, no `kind:'nightly_gate'` result.

**Runtime probes [R].** `--nightly --master-seed 1` emitted `kind:'nightly_gate'` and exit 0, but that JSON exists only when the command is explicitly invoked. `--self-check --baseline committed` and `--collect --baseline committed` both emitted exit 1 with no nightly section. `dist/release.json` from the release workflow cannot contain a nightly check because the command is never issued.

**What works [S].** `runReleaseWorkflow:79-87` does stop at the first nonzero step, so if a nightly command were added it would genuinely block. The missing piece is the wiring, not the mechanism.

**Fix.** Add `{name:'nightly-gate', command:['bun','run','validity:gates','--','--nightly','--master-seed','1']}` to `RELEASE_COMMANDS` after the validity step, and persist the emitted artifact's `reportHash`/`blocked` into `dist/release.json`.
