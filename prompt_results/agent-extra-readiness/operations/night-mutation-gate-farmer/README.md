# Night-mutation-gate farmer — agent-readiness audit

Lens: Night blocks mutations while reads, dry runs and phase advance survive. Persona: an AI
agent probing the public tool surface at Night on a fixed-seed run (no live model provider).

**Verdict: READY-WITH-GAPS.** The Night gate is live at the dispatcher for every call, aliases
and batches re-enter it, and reads plus phase advance survive. But `dry_run: true` on a
mutating tool is refused at Night even though the design docs promise dry-run previews remain
callable.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation exposes `phase: night` and the tick. |
| 2 | Read survival | [02-read-survival.md](02-read-survival.md) | `get_*` reads pass the Night gate. |
| 3 | Dry-run survival | [03-dry-run-survival.md](03-dry-run-survival.md) | Dry run is blocked at Night for mutating tools (gap). |
| 4 | Phase advance | [04-phase-advance.md](04-phase-advance.md) | `end_phase`/`end_day` remain callable. |
| 5 | Mutation block | [05-mutation-block.md](05-mutation-block.md) | Mutations get `PHASE_NOT_ALLOWED` at the dispatcher. |
| 6 | Alias probe | [06-alias-probe.md](06-alias-probe.md) | Aliases resolve before the gate; no bypass. |
| 7 | Batch probe | [07-batch-probe.md](07-batch-probe.md) | Batch items each re-enter `invokeToolInternal`. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed test covers Night dry run. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
