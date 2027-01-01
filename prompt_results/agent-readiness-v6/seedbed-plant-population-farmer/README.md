# Prompt: The seedbed and plant-population farmer

Static, source-first audit of `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`.
Re-derived from the current tree on 2026-12-29. Prior report contents were overwritten;
`prior/` and `probes/` were left untouched (neither exists in this folder).

## Verdict (post-remediation, 2026-12-31)

**Functional** — all twelve findings in [findings-and-fixes.md](findings-and-fixes.md)
are implemented and verified on the current tree. The planting pipeline is live end to
end and the persona's core edge reaches the default zoned field: planter depth,
downforce, plate/meter, tender cleanout, implement weight/tyre pressure and traffic lane
flow through the zoned commitment into the zone stand's establishment factor and yield
potential; stand emergence is observable (zone rows plus a field roll-up);
crusting is live per zone; replants are pre-checked and guarded; and a fully occupied
field refuses instead of burning seed.

- **Technical support:** implemented. Zoned planting shares the whole-field
  establishment parser/validator and applies the same seedbed/setup terms; the
  observation, replant, occupancy, SKU and seed-cost seams were repaired.
- **Economic result:** not re-probed at runtime. No fixed-seed dispatcher probe was run;
  source-derived arithmetic supports the persona loop but no seed-1 or reference-year
  profitability claim is made here. See [verification.md](verification.md) for the exact
  commands and tests that were run.

## Pre-remediation audit snapshot (2026-12-29, preserved)

> Recorded before remediation; retained as historical evidence. Current state is the
> post-remediation verdict above.

**Partially functional** — source-verified only. The planting pipeline is live end to end
(ticket → binding → seed consumption → zoned stand → NAV), but the persona's core edge
(seedbed depth, downforce, plate/meter, tender cleanout, compaction tuning) is silently
dropped on the default zoned field, stand emergence is unobservable, crusting is inert, and
a late zoned replant can crash a tick.

- **Technical support:** partial. Plant creation, activation, seed settlement, stand
  creation and NAV valuation exist and are called; several advertised establishment
  levers are dead on the default (zoned) path; observation/replant has a crash path.
- **Economic result:** not re-probed. No fixed-seed dispatcher probe was run (no operator
  authorization for a runtime probe). Source-derived arithmetic only; no seed-1 or
  reference-year profitability is claimed for this persona.

## Fixed audit context (recorded before evidence)

| Item | Value | Evidence class |
|---|---|---|
| Proposed fixed seed | `--seed 1` (not run) | historical / planned |
| Ruleset id | `realism_v1` | source-verified (`run-config.ts#resolveRunConfig`) |
| Opening scenario | single 40-acre tenant field `F-001`, two opening strip zones, `cellM: 1`, zones/grid enabled | source-verified (`scenario.ts#buildStartingState`, `buildOpeningStripZonesForField`) |
| Active domains | `farm`, `machinery`, `storage` (machines + structures present) | source-verified (`active-domains.ts#activeDomains`) |
| Horizon | 365 days, four phases per day | source-verified (`lat.md/scheduler.md`, `lat.md/crops.md`) |
| Runtime probe | none | — |

## Evidence classes used

- **source-verified** — read from current `src/` / `lat.md/`.
- **committed-artifact** — prior report or committed artifact; dated, not proof of today.
- **runtime-probed** — not used in this pass.
- **historical** — prior finding IDs / prior conclusions carried forward only as leads.

## Report contents

- [verification.md](verification.md) — anchor/symbol/line verification and method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regressions.
- [01-orientation.md](01-orientation.md)
- [02-populations.md](02-populations.md)
- [03-seedbed-downforce.md](03-seedbed-downforce.md)
- [04-planting-settlement.md](04-planting-settlement.md)
- [05-early-threats.md](05-early-threats.md)
- [06-stand-value.md](06-stand-value.md)
- [07-profit.md](07-profit.md)

## Method

1. Read `lat.md/` design docs (non-test, excluding `lat.md/tests/**` and `lat.md/.cache/**`),
   root `README.md` and `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md` and
   `tools.md` as the implementation map.
2. Traced every stage of the persona loop from `TOOL_REGISTRY` → provider schema →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → handler → engine
   mutation → scheduler/Night → observation → ledger/NAV → invariants.
3. Recorded an evidence matrix per stage. Every material claim is source-verified unless
   labelled otherwise.
4. No runtime probe; no `bun test`; no full check chain; no live model provider.
