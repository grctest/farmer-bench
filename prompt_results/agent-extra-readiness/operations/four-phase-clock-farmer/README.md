# Four-phase clock farmer — agent-readiness audit

Lens: a crop year advances exactly 1460 ticks in canonical system order. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The tick base, canonical order, per-phase commit and multi-day
sleep cascade are live and correct; the hour fields of `PHASE_WINDOWS` and the derived
`MAX_ROUNDS_PER_DAY` are advisory rather than enforced, and a horizon-edge sleep can still
simulate one day past the declared horizon.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation publishes year, day, phase, tick and date. |
| 2 | Tick base | [02-tick-base.md](02-tick-base.md) | `TICKS_PER_CROP_YEAR` is 365 × 4 = 1460 and is consumed by the engine. |
| 3 | Phase windows | [03-phase-windows.md](03-phase-windows.md) | Round budgets are enforced per phase; hour fields are labels. |
| 4 | Canonical order | [04-canonical-order.md](04-canonical-order.md) | `runTick` iterates the supplied systems and rejects out-of-order sets. |
| 5 | Phase commit | [05-phase-commit.md](05-phase-commit.md) | Each boundary advances the clock once and commits one snapshot. |
| 6 | Multi-day sleep | [06-multi-day-sleep.md](06-multi-day-sleep.md) | Sleep walks phase by phase, so every intervening phase commits. |
| 7 | Comparability | [07-comparability.md](07-comparability.md) | Seed-addressed draws plus exact system-set assertion. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | V5 derives 1460 from the clock contract, not a literal. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
