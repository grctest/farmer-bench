# The four-phase-clock farmer

Audit of FarmBench's exact-tick clock for a 365-day crop year:
`DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460`.

Prompt: `prompts/extra-prompts/operations/01-four-phase-clock-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree and fixed-seed `--seed 1` dispatcher probes.

## Overall verdict

**Pass — agent-facing clock defects fixed.** The 1460-tick clock is live, observable, ordered, phase-committed and reproducible, and the audit's agent-facing defects are now enforced in the tree: `end_day` is documented and hinted as reflection-only with `advance_one_day` named for day advances, observations publish a `horizon` block with crop-year progress and the attempt horizon, the reserved canonical slots are documented and tested, and the phase-window hour metadata is clarified. The legacy seed-1 reference artifact (`ruleset: "standard"`, unsealed) remains **Blocked** because its only fix is the excluded 365-day `bun run reference:year` regeneration; `scripts/check-reference-year.ts` already fails on its ruleset mismatch. See [Implementation status](findings-and-fixes.md#implementation-status).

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
- Probes: `probes/probe-clock-core.seed1.ts|out` (original audit), `probes/probe-clock-core.seed1.after-fix.out` (post-fix re-run), `probes/probe-sleep.seed1.ts|out`, `probes/probe-comparability.seed1.ts|out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed dispatcher), `test-verified`, `docs-verified`, `reference-artifact`.
- Full 365-day live dispatcher runs are not practical here (one `end_phase` on seed 1 took ~4.9 s, so 1460 ticks would take roughly two hours). Evidence combines short fixed-seed `--seed 1` dispatcher probes, source verification, focused unit/property tests, and the committed seed-1 reference artifact for year-scale context. This limitation is recorded in [verification.md](verification.md).


## Post-implementation status (2026-12-31)

The stage findings above are the original audit evidence and are kept intact. The implementation pass closed them as follows:

- **F1 (High) — Implemented and verified.** `end_day` is documented as reflection-only and points to `advance_one_day`; all non-reflection `enablingTool: 'end_day'` advisories now name `advance_one_day`; a script-level gate rejects future reflection-only hints from tool handlers; regression test `tests/unit/extra-four-phase-clock-farmer.test.ts` and the re-run probe confirm the behavior.
- **F2 (Medium) — Implemented and verified.** `Observation` now carries `horizon: { ticksPerCropYear, ticksRemainingInYear, horizonEndAbsoluteDay?, horizonTicksRemaining? }`.
- **F3 (Low) — Implemented and verified.** Reserved slots documented and covered by a canonical-order test.
- **F4 (Low) — Implemented and verified.** `PHASE_WINDOWS` hour metadata clarified in source and `lat.md`.
- **F5 (Low) — Blocked.** The legacy unsealed `ruleset: "standard"` reference artifact requires the excluded 365-day `bun run reference:year` regeneration; `scripts/check-reference-year.ts` already fails on the stale ruleset.
- **F6 (Low) — Implemented and verified.** `wake_in_days: 1` is a full-day sleep in the current parser and is covered by a regression test.

Verification commands and results are recorded in [verification.md](verification.md).
