# Stage 1 — Orientation

Does the agent see the command surface and publication preconditions?

**What works [S].** `lat.md/scripts-and-tooling.md#Calibration and release:35-37` names `scripts/release.ts#runReleaseWorkflow` and the fixed-order `RELEASE_COMMANDS`. The code defines those commands at `scripts/release.ts:30-55`: release-metadata, security, types, lint, architecture, catalog, `validity:gates -- --self-check --baseline committed`, golden, cli-help, smoke. `lat.md/season-workflows.md#Reports:41-47` describes report assembly and `writeSeasonReport`. `lat.md/validity.md#Publication gates:9-11` defines V1–V9 plus conditional V10 and `validityReleaseReport`.

**What is broken [S].** An agent playing the season has no report/publication tool: `src/farmbench/engine/observe.ts#buildObservation` has no release/gate field and `src/farmbench/tools/input-schema-fallbacks.ts` has no release keys (grep: zero hits). `get_season_manifest` is read-only (`lat.md/season-workflows#Manifests and sealing:21`), and `writeSeasonReport` is reachable only through `src/farmbench/season/cli.ts:255` and the `ops-season` barrel. The preconditions (validity gates, dominance seeds) are not observable from the game surface.

**Fix.** Add a `publication` block to observation with the release command list, gate status and dominance seed count; expose a `get_release_status` read tool.
