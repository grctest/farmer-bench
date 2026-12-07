# Night-mutation-gate farmer

Audit lens: during Night, mutations are blocked while reads, dry runs and phase advance survive.

Fixed evidence setup (audit brief): seed 42, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. No dispatcher probe was run (not authorized); runtime is
**not re-probed** and all findings are source-verified.

## Overall verdict

**Partially functional.** The Night mutation gate is live in `invokeToolCore`, applies to
single calls and to every atomic call inside a batch, and lets read-only tools and `end_phase`
through. Two documented guarantees are not met: a `dry_run` preview of a mutating tool is
refused at Night, and the tool list still advertises mutating `*`-phase tools during Night. A
Night recovery hint also points at `advance_one_day`, which Night rejects.

## Technical vs economic result

- Technical: gate effective for real mutations; read survival works; batch/alias re-entry
  works; dry-run and tool-list observability are wrong.
- Economic: not assessed (out of lens).

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2 Read survival | [stage-2-read-survival.md](stage-2-read-survival.md) | Functional |
| 3 Dry-run survival | [stage-3-dry-run-survival.md](stage-3-dry-run-survival.md) | Broken |
| 4 Phase advance | [stage-4-phase-advance.md](stage-4-phase-advance.md) | Partial |
| 5 Mutation block | [stage-5-mutation-block.md](stage-5-mutation-block.md) | Functional |
| 6 Alias probe | [stage-6-alias-probe.md](stage-6-alias-probe.md) | Functional |
| 7 Batch probe | [stage-7-batch-probe.md](stage-7-batch-probe.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Partial |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification:
[verification.md](verification.md).

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 0 |
