# Seed-production farmer - agentic readiness audit

Audit header (applies to every document here):

- Persona: seed-production farmer whose output is certified seed SKUs, not grain.
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe run).
- Ruleset: `standard` default; single realism mode for spatial features.
- Opening scenario: default opening farm, 365-day horizon, four phases/day. No live model provider.
- Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
- Runtime behavior is **not re-probed**.

## Verdict

- Overall: **Not functional**.
- Technical support: **Not functional** for the persona - the seed-lot identity, purity, saved-seed and relicensing gates all work on *purchased* seed, but the farm has no path to produce, condition or sell a certified seed SKU as its output (`SeedLotState` is created only by an input order or an emergency replant; harvest writes ordinary grain lots with a germination field, never seed lots; no tool sells seed). The stewardship gates also carry two open defects (double fine, SKU gate fails open).
- Economic viability: **Not verifiable**; with no seed-output path there is no seed-revenue economics to test from source.

## Index

| Document | Stage |
| --- | --- |
| [01-identity-and-isolation.md](01-identity-and-isolation.md) | Identity and isolation |
| [02-purity-gates.md](02-purity-gates.md) | Purity gates |
| [03-saved-seed.md](03-saved-seed.md) | Saved seed |
| [04-relicensing.md](04-relicensing.md) | Relicensing |
| [05-profit-and-recurrence.md](05-profit-and-recurrence.md) | Profit and recurrence |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Method and limits |

Severity counts: Critical 1, High 2, Medium 1, Low 1.

## Headline

The persona's product does not exist in the engine. `SeedLotState` (`src/farmbench/engine/state/foundation-seams.ts`) is minted only by an input purchase (`src/farmbench/engine/input-market.ts`) or an emergency replant (`src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`), and no registered tool sells seed. Harvest sets `germinationPct` on grain lots but never converts them into seed. Against that, the SKU/isolation/refuge/saved-seed/relicensing gates are real, with SP-01 (double fine, no per-lot idempotency) and SP-03 (`seedSkuGateMet` fails open without a programme id) reproducing.
