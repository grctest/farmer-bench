# Findings and fixes — nightly harness gate

Severity order: Critical → High → Medium → Low. **[S]** source-verified with caller chains; **[R]** runtime-probed (`/tmp/opencode/fb023/nightly.json`). No source edited.

---

## F1 — Critical: nightly artifact builder is dead code [S]

**File/symbol:** `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:357-367` (`schemaVersion:1`, `reportHash: canonicalHash(report)`, `report`). Caller grep: zero references anywhere in `src/`, `scripts/`, `tests/`. `scripts/validity-gates.ts#runNightly:156-174` prints a hand-picked subset instead.

**Impact:** no content hash exists for a nightly run, so sampled drivers/horizons and the seed set cannot be compared across CI runs or tamper-checked. `lat.md/validity.md:17` documents a reviewable artifact that is never produced.

**Fix:** call it in `runNightly`, print/write the artifact, add `--check <artifact>` to compare `reportHash`.

---

## F2 — High: release workflow never invokes the nightly gate [S/R]

**File/symbol:** `scripts/release.ts#RELEASE_COMMANDS:30-55` (no `--nightly` step), `#writeReleaseJson:129-141` (only name + exitCode). `scripts/validity-gates.ts#main:85-87` routes `--nightly` only when explicitly passed.

**Probe [R]:** `bun run validity:gates -- --nightly --master-seed 1 --pretty` → exit 0, `kind:'nightly_gate'`, `blocked:false`; this output is absent from self-check/collect/release artifacts.

**Fix:** add a nightly command step to `RELEASE_COMMANDS` and persist `blocked`/`reportHash` in `dist/release.json`.

---

## F3 — High: nightly `blocked` never reaches V1–V9 [S]

**File/symbol:** `src/farmbench/validity/gates.ts#ValidityEvidence:151-166` and `#evaluateValidityGates:188-244` have no nightly section; `ValidityVerifiers:93-100` has no nightly hook. `scripts/validity-gates.ts#runNightly:145-176` and `#runCollection:292-395` are disjoint branches (`main:78-90`).

**Fix:** add a nightly evidence section and gate that fails closed on `blocked` or missing evidence; merge `baselineGate.pass` into `publishable`.

---

## F4 — Medium: emitted nightly JSON hides the seed-set hash and scope fields [S/R]

**File/symbol:** `scripts/validity-gates.ts#runNightly:156-174` prints only selected fields; `nightly-harness.ts#BlockingReport:55-56` includes `seedSetHash`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded`, `endToEndFailures`.

**Probe [R]:** emitted JSON had no `seedSetHash` key.

**Fix:** print the full report or the artifact from F1.

---

## F5 — Medium: `requireMinimums` not set by the CLI nightly path [S]

**File/symbol:** `scripts/validity-gates.ts#runNightly:150-155` omits `requireMinimums`; `nightly-harness.ts:320-323` sets `belowMinimums` only when true. `lat.md/validity.md:17` says the release gate passes true.

**Fix:** pass `requireMinimums: true` and expose count flags for regression probes.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `buildNightlyArtifact` has zero callers — no hashed artifact [S] |
| F2 | High | Release workflow never runs `--nightly`; no nightly entry in `dist/release.json` [S/R] |
| F3 | High | Nightly `blocked` outside V1–V9 [S] |
| F4 | Medium | Printed JSON omits `seedSetHash`/scope [S/R] |
| F5 | Medium | `requireMinimums` not passed by CLI [S] |
