# The night-mutation-gate farmer

Audit of FarmBench's Night mutation gate: whether Night blocks mutations while
reads, dry runs and phase advance survive, end-to-end through the public tool
surface and across the 365-day season.

Prompt: `prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree and fixed-seed
`--seed 1` dispatcher probes.

## Overall verdict

**Implemented — the gate is live, leak-free, and every flagged Night-surface
gap is now enforced and verified.**

- The gate itself works: in a session whose clock is `night`, all non-read-only
  tools are refused with `PHASE_NOT_ALLOWED` and zero state changes, every
  read-only tool survives, aliases and batches re-enter the gate, and
  `end_phase` still escapes to morning.
- Post-fix, the standard-loop evening close reports `skippedPhases: ['night']`
  and publishes the committed phase/day, and `get_observation` exposes
  `rounds.interactive: false` at night.
- Post-fix, `dry_run` previews are callable at Night on cloned state; the night
  tool surface advertises only callable tools (reads, clock tools, and dry-run
  previews); and a rejected `M/A/E` tool / `end_day` points at `end_phase`
  rather than the refused `advance_one_day`.
- `get_sensors` (the replacement for the removed `list_sensors`) is read-only
  and admitted at Night.
- Seed-1 night-resume coverage lives in
  `tests/unit/runner/night-mutation-gate.test.ts` and
  `probes/probe-night-gate-after-fix.seed1.ts`; the committed
  `docs/reference/scripted-year-baseline.json` was intentionally not
  regenerated (see F6).

See the "Implementation status" section in
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding evidence.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partial — night is never observed in normal play; observation does show `phase: night` when a night clock is present | `source-verified`, `runtime-probed` |
| [02 Read survival](02-read-survival.md) | Works — 183/183 read-only tools admitted; one pure read (`list_sensors`) is mis-flagged and blocked | `source-verified`, `runtime-probed` |
| [03 Dry-run survival](03-dry-run-survival.md) | Broken vs. docs — `dry_run` previews are refused at night | `source-verified`, `runtime-probed`, `test-verified`, `docs-verified` |
| [04 Phase advance](04-phase-advance.md) | Works — `end_phase` leaves night; the phase hint given to agents is a dead end | `source-verified`, `runtime-probed` |
| [05 Mutation block](05-mutation-block.md) | Works — 0 leaks in a 221-tool sweep, 0 state changes | `source-verified`, `runtime-probed` |
| [06 Alias probe](06-alias-probe.md) | Works — aliases share the canonical gate; case/space variants are `NOT_FOUND` | `source-verified`, `runtime-probed` |
| [07 Batch probe](07-batch-probe.md) | Works — each atomic call re-enters `invokeToolCore`; misplaced phase tools fail the batch | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Gate holds in probes; the committed seed-1 year never exercises it | `source-verified`, `runtime-probed`, `reference-artifact` |

The stage table above records the original audit results. Post-fix behavior is
recorded in the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and re-probed by
`probes/probe-night-gate-after-fix.seed1.ts`.

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes
- Stages: [01-orientation.md](01-orientation.md), [02-read-survival.md](02-read-survival.md), [03-dry-run-survival.md](03-dry-run-survival.md), [04-phase-advance.md](04-phase-advance.md), [05-mutation-block.md](05-mutation-block.md), [06-alias-probe.md](06-alias-probe.md), [07-batch-probe.md](07-batch-probe.md), [08-evidence-settlement.md](08-evidence-settlement.md)
- Probes:
  - `probes/probe-night-gate-surface.seed1.ts` + `.out`
  - `probes/probe-night-gate-sweep.seed1.ts` + `.out`
  - `probes/probe-night-gate-multiday.seed1.ts` + `.out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed seed-1
  dispatcher probes), `test-verified`, `docs-verified`, `reference-artifact`.
- A full 365-day live dispatcher year is impractical here (~10 s+ per simulated
  day, and the committed reference year already runs 365 days). Year-scale
  evidence is therefore a 10-day fixed-seed walk plus a day-365 Night boundary
  probe, backed by the committed seed-1 reference artifact
  (`docs/reference/scripted-year-baseline.json`). That artifact is produced by
  the scripted driver, which never sits in Night, so it does not evidence the
  gate. The limitation is recorded in [verification.md](verification.md).
