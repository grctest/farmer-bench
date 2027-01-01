# The burn-threshold farmer — agent-extra readiness audit

Audit of `prompts/extra-prompts/spatial/01-burn-threshold-farmer.md` against the current tree (`realism_v1`, seed 1).
The lens is narrow: are the per-cell burn thresholds live, observable, and correct, and do they avoid the legacy whole-field mean-dilution, end to end through the public tool surface?

## Verdict

**Ready — all nine findings implemented and verified (2026-12-31).** The per-cell burn curve was already live and correct; the observability, harvest-settlement, spray-cap, season-mean and helper-authority gaps are now closed: the threshold table is on the read-only `get_burn_thresholds` tool, `get_field_status`/`get_grid_status` publish settled `qDay`/per-zone `qDay`/the bounded burn receipt (not the M/A/E placeholder), the zoned harvest applies a season-mean zone quality residual, the per-cell spray cap matches `SPRAY_DAMAGE_CAP` (0.7), and `qDayForCell`/`closeDayCell` share one default weighting. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding table and [verification.md](verification.md) for the exact commands and probes. The original 2026-12-29 audit verdict is preserved below.

**Original audit verdict (2026-12-29): Partially ready — core mechanic is live and correct, observability is not.**

- The per-cell burn curve is genuinely wired: the grid kernel (`nutrientCellTick`), the Night burn receipt (`burnReceiptForZones`), and the legacy scalar wrapper (`applyCropNutrientUptake`) all call the same `burnFactorsForSoil`, and the zone commit path applies an over-rate pass only to the treated zone (probe 4: Z-01 81,000/81,000 burned, Z-02 0/80,800; `qDayByZone` 0.907 vs 0.969).
- What is missing for an AI agent: the threshold table is not on any tool, the settled `qDay`/burn receipt is not exposed by any tool, `get_grid_status` shows placeholder `fieldQDay = 1` on every non-Night tick, and the `workedFraction` partial-coverage guard is inert in live runs because zone commits only fire at `zoneProgress === 100`.
- A real numeric divergence was found: `sprayDamageForDeposit` (zone helper) caps at `SPRAY_DAMAGE_CAP = 0.7` while the per-cell kernel `sprayDepositCell` hard-codes a `0.5` cap, so they disagree above 2.5× label (probe 2: 0.60 vs 0.50 at 3×).

## Evidence classes

- `runtime-probed` — fixed-seed `--seed 1` dispatcher / pure-function probes in `probes/` (short runs, not a full 365-day dispatcher year; see `verification.md` for the year-scale evidence used instead).
- `source-verified` — file/symbol reads, live-caller greps.
- `doc-verified` — `lat.md` and `README.md` as required by the prompt.

## Report contents

- [verification.md](verification.md) — method, probes, sources, limitations
- [01-orientation.md](01-orientation.md) — what the agent can see before acting
- [02-threshold-table.md](02-threshold-table.md) — threshold table vs legacy scalar triggers
- [03-burn-evaluation.md](03-burn-evaluation.md) — per-cell burn vs scalar, mean dilution
- [04-partial-coverage.md](04-partial-coverage.md) — `workedFraction` and partial passes
- [05-live-callers.md](05-live-callers.md) — caller chain of every named helper
- [06-ruleset-gating.md](06-ruleset-gating.md) — grid + zones gating and documentation
- [07-damage-settlement.md](07-damage-settlement.md) — does burn reach quality, yield, NAV
- [08-evidence-settlement.md](08-evidence-settlement.md) — year-scale evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Probes

| Probe | What it shows |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | Tools/observation do not expose thresholds, per-cell state, `qDay`, or `burn` |
| `probes/probe-02-threshold-parity.seed1.ts` | Table rows match constants; burn parity; spray cap divergence at 3× |
| `probes/probe-03-mean-dilution.seed1.ts` | Field mean hides a half-field burn; `coverageCappedRate` caps partial passes |
| `probes/probe-04-live-burn.seed1.ts` | Dispatcher run: zone-scoped over-application burns the treated zone only; `workedFraction` always 1 |

Run any probe with `bun <path>`; each `.out` file is the captured stdout of the run.
