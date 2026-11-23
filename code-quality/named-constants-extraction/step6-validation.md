# Step 6 — Validation (read-only)

Step 6 of the extraction loop: run `bun run types`, `bun run lint`,
`bun run check`, `bun run reference:check`, and `lat check` to prove the
reference year and golden hashes are unchanged. This audit applied no changes,
so these runs establish the **baseline** that any later implementation must
match. All commands were read-only; no file was modified to make a check pass.

## Environment

- `bun` is not on `PATH`; two binaries were located:
  `/workspace/.tools/bun` (v1.4.4) and `/workspace/.tools/bun1314/bin/bun`
  (v1.3.14, matching `package.json` `packageManager`).
- Source files in this working tree have CRLF line terminators even though
  `biome.json:8` pins `lineEnding: "lf"` (verified: `core/units.ts` has
  213 CR / 213 LF). This makes Biome's formatter report every converted line.

## Command results

### `bun run types` — PASS

```
$ tsc --noEmit
=== EXIT: 0 ===
```

### `bun run reference:check` — PASS

```
$ bun run scripts/check-reference-year.ts
Reference year verified (3 seeds, 1 fields, 12 scenarios).
=== REF CHECK EXIT: 0 ===
```

This is the gate that recomputes the scripted 365-day reference against
`docs/reference/scripted-year-baseline.json`; its pass confirms the committed
opening/terminal NAVs, profit cents, harvested-lot counts and hashes are
intact. [[lat.md/validity-evidence#Baselines]]

### `bun run lint` — FAIL (pre-existing CRLF artifact)

```
Checked 1183 files in 4s. No fixes applied.
Found 42 errors.
Found 295 warnings.
Found 1 info.
check ━━...
  × Some errors were emitted while running checks.
error: script "lint" exited with code 1
```

Sample diagnostic shows the line-ending nature (`·␍` on each line, e.g. the
`BUSHEL_WEIGHT_POUNDS[crop] * KILOGRAMS_PER_POUND` block in `core/units.ts`).
The 42 errors are format diffs caused by CRLF-vs-LF, not code-quality defects
in the audited literals; no file was reformatted.

### `bun run check` — FAIL (pre-existing; stops at lint)

```
Found 42 errors.
Found 295 warnings.
error: script "lint" exited with code 1
error: script "check" exited with code 1
```

`check` runs `lint` first (`package.json:15`), so it fails for the same CRLF
reason before reaching type-check, architecture, catalog, reference or test
gates. The individual gates that were run independently passed where noted.

### `lat check` — FAIL (no detail exposed)

The `lat_check` tool returned only `Check failed` with no diagnostic list, and
no `lat` CLI is installed (`bunx lat check` → `could not determine executable
to run for package lat`). `lat.md/` was not modified. This failure is
pre-existing and outside this audit's read-only scope.

## Interpretation for the proposed extractions

- Because F-01–F-07 are value-preserving (only the reference to a value
  changes), the expected post-implementation results are identical:
  `types` exit 0 and `reference:check` printing the same verification line.
  Any divergence would prove a value or computation was altered and must be
  reverted.
- `lint` and `check` must be re-run in an environment with LF line endings
  (or with the CRLF artifact corrected by the operator) before they can serve
  as clean gates; this audit did not normalize line endings.
- `lat check` must be re-run after the proposed `// @lat:` backlinks land; the
  current failure should be diagnosed separately before attributing any new
  error to those links.
- No golden fixtures (`tests/golden/**`) were touched, so no `Golden-Update`
  trailer or `CHANGELOG` comparability note is required for this analysis.
  [[README.md]] and [[CONTRIBUTING.md]] golden-update rules are noted for the
  later implementation request.
