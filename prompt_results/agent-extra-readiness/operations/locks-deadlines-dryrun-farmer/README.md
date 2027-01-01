# Locks, deadlines and dry-run protections: agent-operations audit

Prompt: `prompts/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md`
Audit date: 2026-12-29
Seed: `1` (live dispatcher probes), plus the committed seed-1 reference artifact for year-scale context.

## Post-implementation verdict (2026-12-31)

**Working — all nine findings implemented and verified.** The three protections are live, faithful and observable through the public tool surface:

- Handler-owned `dry_run` branches no longer compete with the wrapper: `invokeDryRun` strips the flag before calling the handler, so `lay_up_machine`/`unlay_machine` previews report real state diffs.
- `advance_one_day` no longer accepts `dry_run`; it returns `VALIDATION_ERROR` at `/dry_run` instead of a synthetic `stateChanged:false` envelope.
- Per-tool `acceptsDryRun` is honoured everywhere (`deliver_to_coop` previews as declared), `PREVIEW_ONLY` is informational, and `DRY_RUN_DOMAINS` has a single source.
- `buildObservation` accepts and projects `phaseLocks`; `lockedUntilPhase` is the computed clearing phase (`afternoon` at the seed-1 morning lock).
- The `set_tax_election` dry-run returns the registered domain code `NO_BASIS` instead of `HARNESS_ERROR`.
- A dedicated seed-1 operations regression test covers lock metadata, deadline/lock observation, faithful previews and dry-run refusals.

The committed seed-1 year artifact remains legacy (`ruleset: "standard"`) and was intentionally not regenerated per the implementation task's no-regeneration rule; see [verification.md](verification.md) for the comparability note. All audit evidence below is preserved as originally written.

## Original audit verdict (2026-12-29)

**Working with defects (pass with findings).** The three protections are live through the public tool surface, but several seams are unfaithful or dead:

| Stage | Question | Result |
|---|---|---|
| 1. Orientation | Do observations surface deadlines and active 3-strike locks before acting? | **Yes** — `deadlines` (7 rows on seed-1 day 1) and `phaseLocks` (dispatcher-attached) reach `get_observation` |
| 2. Tool invocation | Does `invokeTool` return documented result codes for blocked/locked calls? | **Yes** — `PHASE_NOT_ALLOWED`, `VALIDATION_ERROR`, `LIMIT_REACHED`, `NOT_FOUND` all observed |
| 3. Lock metadata | Does a locked tool report `lockedUntilPhase`? | **Yes, but literal** — reports `"next phase"` plus real `clearingPhase`/`expectedRecoveryTick` |
| 4. Dry-run support | Does `toolAcceptsDryRun` gate previewable tools? | **Mostly** — 352/526 admitted, schema/flag parity is exact; `deliver_to_coop`'s declared flag is dead |
| 5. Dry-run wrapper | Does `withDryRun` guarantee no live-state mutation? | **Yes** — live state hash is unchanged across previews |
| 6. Dry-run invoke | Does `invokeDryRun` return a faithful preview? | **No for 3 tools** — `lay_up_machine`, `unlay_machine`, `advance_one_day` report `stateChanged:false` when a real call mutates state |
| 7. Observation rebuild | Does `buildObservation` reflect deadline/lock state after each call? | **Deadlines yes, locks no** — locks are attached only by the dispatcher's `get_observation` decoration |
| 8. Evidence and settlement | Does a fixed-seed year evidence the protections? | **Not in the committed year artifact** — seed-1 dispatch loop is deterministic, but `scripted.ts` never exercises dry-runs, locks or deadline reads |

## Findings at a glance

| ID | Severity | Title |
|---|---|---|
| F1 | Medium | Handler-level `dry_run` branches beat `withDryRun`, so real mutations preview as `stateChanged:false` |
| F2 | Medium | `advance_one_day` (a dispatcher-owned clock mutation) is dry-run admitted and returns a false preview |
| F3 | Medium | `deliver_to_coop`'s `acceptsDryRun: true` is dead; dispatcher rejects `dry_run` |
| F4 | Low | Phase locks are not in `buildObservation`; only `get_observation` telemetry sees them |
| F5 | Low | `lockedUntilPhase` is the literal `"next phase"` instead of the computed `clearingPhase` |
| F6 | Low | Duplicate `DRY_RUN_DOMAINS` allowlist in two modules (drift risk) |
| F7 | Low | Docs name `rest_until_fit` (which does not exist) as the explicit dry-run refusal |
| F8 | Low | No test or year-artifact counter covers known-tool lock metadata |
| F9 | Medium | `set_tax_election` emits unregistered `NO_BASIS`, so its dry-run returns `HARNESS_ERROR` |

Full detail and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [README.md](README.md) — this index and verdict
- [verification.md](verification.md) — evidence classes, probe log, tests, limitations
- [01-orientation.md](01-orientation.md)
- [02-tool-invocation.md](02-tool-invocation.md)
- [03-lock-metadata.md](03-lock-metadata.md)
- [04-dry-run-support.md](04-dry-run-support.md)
- [05-dry-run-wrapper.md](05-dry-run-wrapper.md)
- [06-dry-run-invoke.md](06-dry-run-invoke.md)
- [07-observation-rebuild.md](07-observation-rebuild.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read the current file and traced the live caller chain to an observable effect. |
| `runtime-probed` | Executed a fixed-seed (`--seed 1`) dispatcher probe; raw output saved under `probes/*.out`. |
| `test-verified` | Ran the focused existing test suite. |
| `docs-verified` | Checked the claim against the relevant `lat.md` document. |
| `reference-artifact` | Inspected the committed `docs/reference/scripted-year-baseline.json` for year-scale context (not re-run). |

## Method and year-scale limitation

All runtime evidence comes from four fixed-seed (`seed: "1"`) dispatcher probes committed under `probes/`, plus the focused unit tests listed in [verification.md](verification.md). A full 365-day live dispatcher year was not run (a single `end_phase` costs several seconds in this environment; 1,460 ticks would take hours). Year-scale evidence relies on source trace of the 365-day horizon, the committed seed-1 reference artifact, and the deterministic short-horizon probes documented in [08-evidence-settlement.md](08-evidence-settlement.md). That limitation is recorded in [verification.md](verification.md).

No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified during the original audit. Only this report folder and its `probes/` were written.

## Post-implementation note

The follow-up implementation on 2026-12-31 modified `src/`, `tests/` and `lat.md/` to close F1–F9; the original audit text above is unchanged. New probe outputs were written alongside the originals as `probes/*.seed1.after.out`; the original `.out` evidence is untouched.
