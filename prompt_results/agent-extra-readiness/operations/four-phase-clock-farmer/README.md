# The four-phase-clock farmer

Audit of FarmBench's exact-tick clock for a 365-day crop year:
`DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460`.

Prompt: `prompts/extra-prompts/operations/01-four-phase-clock-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree and fixed-seed `--seed 1` dispatcher probes.

## Overall verdict

**Pass with agent-facing defects.** The 1460-tick clock is live, observable, ordered, phase-committed and reproducible. Two agent-facing contract defects remain: the `end_day` tool description and eleven `enablingTool: 'end_day'` advisories contradict dispatcher behaviour outside reflection, and observations expose `tick` but not the attempt horizon or crop-year progress. The committed year-scale seed-1 reference artifact is legacy (`ruleset: "standard"`, no seal), so year-scale evidence is indirect rather than freshly re-run.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works with an observability gap | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Tick base](02-tick-base.md) | Works — 1460 is the real step unit | `source-verified`, `runtime-probed`, `test-verified` |
| [03 Phase windows](03-phase-windows.md) | Works — 4 phases/day, night non-interactive, round budgets enforced | `source-verified`, `runtime-probed` |
| [04 Canonical order](04-canonical-order.md) | Works — 13 live systems run in canonical order; 3 slots reserved | `source-verified`, `runtime-probed`, `test-verified` |
| [05 Phase commit](05-phase-commit.md) | Works — exactly one commit per tick boundary, no gaps or doubles | `source-verified`, `runtime-probed` |
| [06 Multi-day sleep](06-multi-day-sleep.md) | Works — sleep commits every intervening phase and matches stepping | `source-verified`, `runtime-probed` |
| [07 Comparability](07-comparability.md) | Works — two seed-1 runs produce identical clock, trace and state hash | `source-verified`, `runtime-probed`, `test-verified` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Tick count is real; year-scale evidence is indirect | `source-verified`, `runtime-probed`, `reference-artifact` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes
- Stages: [01-orientation.md](01-orientation.md), [02-tick-base.md](02-tick-base.md), [03-phase-windows.md](03-phase-windows.md), [04-canonical-order.md](04-canonical-order.md), [05-phase-commit.md](05-phase-commit.md), [06-multi-day-sleep.md](06-multi-day-sleep.md), [07-comparability.md](07-comparability.md), [08-evidence-settlement.md](08-evidence-settlement.md)
- Probes: `probes/probe-clock-core.seed1.ts|out`, `probes/probe-sleep.seed1.ts|out`, `probes/probe-comparability.seed1.ts|out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed dispatcher), `test-verified`, `docs-verified`, `reference-artifact`.
- Full 365-day live dispatcher runs are not practical here (one `end_phase` on seed 1 took ~4.9 s, so 1460 ticks would take roughly two hours). Evidence combines short fixed-seed `--seed 1` dispatcher probes, source verification, focused unit/property tests, and the committed seed-1 reference artifact for year-scale context. This limitation is recorded in [verification.md](verification.md).

