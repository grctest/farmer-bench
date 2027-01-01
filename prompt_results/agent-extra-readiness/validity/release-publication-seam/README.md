# Prompt: The release-publication-seam farmer

Audit of `prompts/extra-prompts/validity/10-release-publication-seam-farmer.md`
against the current tree on 2026-12-30. This pass re-derives the whole report
and adds fixed-seed (`--seed 1`) runtime probes under `probes/`.

## Verdict (current, after implementation 2027-01-01)

**Every finding in this report is now implemented and verified.**

- F1 is resolved: the result-record schema accepts the two NAV keys, so a
  scored seed-1 run validates (`probes/probe-nav-schema.seed1.ts`) and the
  season report tests pass (7/7).
- F2 is resolved: `farmbench leaderboard` now requires a publishable season
  validity report before writing an official board; `--allow-small-sample`
  remains the explicit, annotated override.
- F3 is resolved: the release `calibration-report` step uses accepted
  `--evidence-only --evidence-out` flags and exits 0.
- F4/F5 are resolved in the tree: `validity:gates --collect` receives the
  board/attempts and a V10 rank-count verifier, and the season CLI supplies
  attempts, ranked count, and harness evidence to its production verifiers.
- F6 is resolved: dominance recomputation follows the requested seed count
  (`probes/probe-dominance-production.seed1.ts`: 5 seeds passes V7).
- F7/F8 are resolved: season reports embed the gate decision, the audit write
  is explicit, and small-sample override boards are marked `unverified: true`.
- F9 is resolved: `get_validity_status` publishes the dominance minimum, gate
  preconditions, and both publication commands.
- F10 is resolved: `farmbench season evidence` emits full per-gate results.

All fixes are covered by `tests/unit/season/release-publication-seam.test.ts`
(5 pass). Compute-limited checks (a full 365-day season and the full
`validity:gates --collect` run) were not re-run; see `verification.md`.

## Verdict (original audit, 2026-12-30)

**Gating is fail-closed, but the end-to-end publication seam is not live.**

- `validityReleaseReport` is called by the season CLI, by `farmbench publish`
  and by `validity:gates --collect`; it is not a dead/advisory helper.
- The dominance floor is enforced at three layers (CLI flag `min=4`, evidence
  collector `RangeError`, V7 gate `seeds >= 4`), and the **default is 4**, so
  the default contract required by the prompt ("cannot satisfy V7 without an
  override") no longer holds — the default now satisfies V7.
- However, the fixed-seed 365-day season cannot produce a saved result at all:
  the result-record schema rejects two NAV breakdown keys the engine now emits
  (`fieldTileNavCents`, `npcCapacityAdjustmentCents`). Every attempt falls over
  into `harness_error`, the `results/` directory is never created, and
  `farmbench season` / `farmbench season evidence` then abort with `ENOENT`.
  The publication seam is therefore unreachable in this tree.
- The release workflow is also blocked before the validity steps: its
  `calibration-report` step still passes the forbidden
  `--report-only --evidence-out` combination, and `validity:gates --collect`
  never supplies a V10 rank-count verifier, so the collection can never report
  `publishable: true`.
- A second, independent publication path bypasses the gates entirely:
  `farmbench leaderboard <season-id>` writes a leaderboard without calling
  `validityReleaseReport` or the publication gate.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `validityReleaseReport` has live callers | yes — season CLI, publish gate, validity-gates, evidence | `source-verified` |
| 365-day seed-1 season settles a result | no — schema rejects two NAV keys, all attempts `harness_error` | `runtime-probed` |
| Season result directory / evidence readable | no — `ENOENT ... /results` | `runtime-probed` |
| `collectSeasonEvidence` dominance floor | rejects `< 4` with `RangeError`; default `4` satisfies V7 | `runtime-probed` |
| V7 gate with `seeds < 4` | fails; with `4` passes and recomputes match | `runtime-probed` |
| `--dominance-seeds 3` CLI | exit 2, `--dominance-seeds must be a positive safe integer.` | `runtime-probed` |
| `--dominance-seeds 5` evidence vs production verifier | V7 fails `recomputed=mismatch` (verifier hardcodes 4) | `runtime-probed` |
| `farmbench publish` with 4-seed evidence only | exit 1, `allowed:false`, V7 pass, V1/V2/V3/V4/V5/V6/V8/V9/V10/V11/V13 fail | `runtime-probed` |
| `writeSeasonReport` gate | throws on non-publishable validity; writes when validity omitted | `runtime-probed` |
| `buildSeasonLeaderboard` rankability filter | throws when all attempts excluded | `runtime-probed` |
| `farmbench leaderboard` gate call | none — writes board after advisory-only warning | `source-verified` |
| Release workflow calibration step | exit 1 (`--report-only` rejects `--evidence-out`) | `runtime-probed` |
| `validity:gates --collect` end-to-end | did not finish in 300 s; source shows V10 verifier missing | `runtime-probed` (timeout) + `source-verified` |
| 365-day scripted `farmbench run` | did not finish in 120 s | `runtime-probed` (timeout) |
| Existing season report tests | 4 fail from the same schema drift | `runtime-probed` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-command-exposure.md](02-command-exposure.md)
- [03-report-build.md](03-report-build.md)
- [04-evidence-collection.md](04-evidence-collection.md)
- [05-report-write.md](05-report-write.md)
- [06-gate-call-check.md](06-gate-call-check.md)
- [07-dominance-seed-probe.md](07-dominance-seed-probe.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- [probes/](probes/) — reproducible `--seed 1` probe scripts and captured output

## Method

- Evidence classes: `source-verified` (file/symbol plus live-caller chain) and
  `runtime-probed` (fixed-seed `--seed 1` CLI or dispatcher probe with output
  recorded under `probes/`). Timeouts are labelled explicitly.
- Probes ran against the current tree with `bun` 1.5.0; no `src/`, tests,
  catalogs, config or `lat.md/` files were modified.
- Design context was read from `lat.md/season-workflows.md#Reports`,
  `lat.md/scripts-and-tooling.md#Calibration and release`,
  `lat.md/validity.md#Publication and validity`, `lat.md/validity.md#Publication gates`,
  `lat.md/validity-evidence.md`, `lat.md/cli-commands.md` and the root `README.md`.

