# Stage 8 — Evidence and settlement

Does a fixed-seed regression produce an observable release block, or is the artifact advisory?

**What works [R/S].** A nightly run is observable when explicitly invoked: `kind:'nightly_gate'`, `blocked`, failure arrays and driver samples are printed, and exit code follows `blocked` (`scripts/validity-gates.ts:175`). The harness computes a deterministic `seedSetHash` (`nightly-harness.ts:344`).

**What is broken [S/R].** The release settlement artifact carries no nightly evidence: `dist/release.json` records only step names/exit codes (`release.ts:137-140`), the release step list omits `--nightly`, and no V1–V9 gate consumes `blocked`. The artifact builder that would make the report reviewable is dead (stage 5). A fixed-seed regression that flips `blocked` therefore produces a nonzero CLI exit only for an operator who runs the command by hand; there is no durable, hash-bound record and no publish/no-publish consequence. The nightly gate is advisory.

**Fix.** Emit `buildNightlyArtifact`, write it to an evidence path, add the nightly step to `RELEASE_COMMANDS`, and include its `reportHash` and `blocked` status in `dist/release.json` and the validity release report.
