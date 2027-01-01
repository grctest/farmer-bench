# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with a fixed-seed runtime probe (seed `1`). No live model provider was invoked.

## Evidence classes

- `runtime-probed` — executed the current code in an isolated copy of `src/farmbench` under `/tmp`, using the shipped catalog data copied into the probe workspace. The repository catalog was not modified.
- `source-verified` — inspected the cited source symbols and `lat.md` design docs.

## Runtime probe summary

Base catalog hash: `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`.

| Check | Observed result |
|---|---|
| `createRun` catalog pin equals loader hash | `true` |
| Pin is 64-hex | `true` |
| `restoreRun` matching pin | accepted |
| `restoreRun` changed catalog | `TypeError: run snapshot catalog hash does not match loaded catalog` |
| `createSession` changed catalog | `TypeError: run catalog hash 052868… does not match loaded catalog e072…: replay/resume requires the catalog the run was created with` |
| Manifest `verifyRunManifest` with changed hash | `false` |
| Manifest `verifyRunManifest` with original pin | `true` |
| Manifest observability label tampered | still accepted (`true`) — F-02 |
| `createRun` with forged `catalog.hash` | accepted and recorded forged hash — F-03 |
| Live session after catalog swap | advances; keeps original catalog pin |
| Board separation across 14 config fields | all threw `Leaderboard records must share one provenance identity` |
| `detectAdapterDrift` for difficulty/observability/perturbation/stance/inspectionProbability | `false` — F-04 |
| Real disk swap + `runReplayResume` | exit code `1` with catalog-mismatch message |
| `createRunResultRecord(scoreFarmRun(...))` | throws schema validation error — F-01 |

## Source symbol anchors

| Anchor | File present | Symbol present | Evidence |
|---|---|---|---|
| `src/farmbench/engine/facade.ts#createRun` | yes | yes | pins `catalog.hash`; restore checks mismatch |
| `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` | yes | yes | checks `catalogHash`; observability relaxation at `!stateHasSeam` |
| `src/farmbench/validity/bundles.ts#compareRunArchives` | yes | yes | no production caller in `src/` or `scripts/` |
| `src/farmbench/validity/bundles.ts#detectAdapterDrift` | yes | yes | omits five fairness/profile flags |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | domain-prefixed SHA-256 |
| `src/farmbench/runner/dispatcher.ts#createSession` | yes | yes | calls `assertCatalogHashMatches` |
| `src/farmbench/runner/results.ts#buildLeaderboard` | yes | yes | enforces one provenance identity |
| `src/farmbench/runner/results.ts#resultProvenanceIdentityKey` | yes | yes | uses `rankabilityConfigurationKey` |
| `src/farmbench/cli/commands/replay.ts#runReplayResume` | yes | yes | passes persisted pin into `createSession` |
| `src/farmbench/runner/results.ts#NavBreakdownSchema` | yes | yes | missing two live score fields |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/provenance-integrity.md` | yes |
| `lat.md/validity.md` | yes |
| `lat.md/runner-internals.md` | yes |
| `lat.md/design-decisions.md` | yes |
| `README.md` | yes |

## Probe environment notes

- Bun `1.5.0` in this container; repository declares Bun `1.3.14`.
- Probe workspace: `/tmp/fb-probe-56/repo` (copy of `src/farmbench`, with `node_modules` symlinked).
- No files in `src/`, `tests/`, catalogs, config, or `lat.md/` were modified.
- The existing `prior/` and `probes/` folders are absent and were not created or touched.

## Summary

- Core catalog-pin enforcement: **PASS**.
- Config-to-board separation: **PASS**.
- Replay uses the pin: **PASS**.
- Findings: F-01 (High), F-02 (Medium), F-03 (Medium), F-04–F-07 (Low).

## Post-implementation verification (2026-12-30)

Ran targeted tests only (no full suite, no golden regeneration). Environment: Bun `1.5.0` in this container (repo declares `1.3.14`).

| # | Command | Result |
|---|---|---|
| 1 | `bun test tests/unit/runner/catalog-pin-resume.test.ts` | **PASS** — 4 pass, 0 fail, 8 expect() calls (F-03, F-07) |
| 2 | `bun test tests/unit/persistence/run-manifest.test.ts` | **PASS** — 4 pass, 0 fail, 10 expect() calls (F-02, F-05) |
| 3 | `bun test tests/unit/runner/results.test.ts` | **PASS** — 13 pass, 0 fail, 49 expect() calls (F-01; includes the fixed publication/leaderboard export test) |
| 4 | `bun test tests/unit/validity/scoring-validity.test.ts` | **PASS** — 13 pass, 0 fail, 93 expect() calls (F-04, F-06 `compareRunArchives`) |
| 5 | `bun test tests/unit/cli.test.ts -t "archives and verifies"` | **PASS** — 1 pass, 0 fail, 26 expect() calls (F-06 production CLI wiring) |
| 6 | `bunx biome check <touched files>` | **PASS** — 0 errors, 2 pre-existing shadowing warnings |
| 7 | `bun run lat check` (filtered to touched files) | **PASS** — no errors in any changed lat.md file or source symbol |

Per-test evidence mapping:

- F-01: `tests/unit/runner/results.test.ts` → "accepts a live scoreFarmRun breakdown with tile and capacity fields".
- F-02: `tests/unit/persistence/run-manifest.test.ts` → "rejects a tampered observability label without a provenance seam".
- F-03 and F-07: `tests/unit/runner/catalog-pin-resume.test.ts` → "rejects a caller-supplied catalog with a forged hash" and "a run without a catalog hash pin fails closed on resume".
- F-04: `tests/unit/validity/scoring-validity.test.ts` → "archive comparison, adapter drift, retention and errata corrections are auditable" (difficulty, observability, perturbation, stance and inspectionProbability all assert `requiresNewEntry === true` and differing `adapterConfigDigest`).
- F-05: `tests/unit/persistence/run-manifest.test.ts` → "records and verifies run-config fidelity and stance fields".
- F-06: `tests/unit/cli.test.ts` → "archives and verifies a scored run using its stored run ID" exercises `farmbench compare-archives` and checks `kind: 'compare_archives'`.

### Stale test setup fixed while re-running `results.test.ts`

`bun test tests/unit/runner/results.test.ts` (full file) initially returned 12 pass / 1 fail: "persists immutable score cards and exports a leaderboard from disk" failed with `TypeError: public artifact seed check requires a season manifest to derive seeds` because the test's temp data directory had no season manifest while `writeLeaderboard` (by design) requires one to derive publication seeds. That stale test setup was fixed by writing an empty season manifest (`writeSeasonManifest(dataDir, 'season-1', [])`) before `exportLeaderboard`; the test now passes and the full file is green. No production guard was weakened.

### Re-verification after the lat.md documentation updates

After updating `lat.md/persistence.md`, `lat.md/validity-evidence.md` and `lat.md/cli-and-operations.md` to match the implemented behavior, `bun run lat check` reported no errors in any changed file (the repo-wide run still reports pre-existing errors in unrelated lat sections and tests).
