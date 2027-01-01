# The breeding and genetics farmer — agentic-readiness audit

Re-derived source-first on 2026-12-29 from the current tree for
`prompts/scenario-prompts/47-breeding-genetics-farmer.md`.

> **Implementation status (2026-12-30): all findings F-BG-01 .. F-BG-13 are
> implemented and verified.** The verdict below records the pre-fix audit state;
> see the Implementation status section at the end of this file and
> [findings-and-fixes.md](findings-and-fixes.md) for per-finding fixes and
> regression evidence.

## Pre-remediation audit verdict (2026-12-29, preserved)

- **Overall: Partially functional** (technical support).
- **Technical support:** the public tool surface, registries, ledger, sale
  gates, Night hooks and invariants exist, but several staged gates fail so the
  genetics loop is not end-to-end. The strongest blockers are the
  `get_genetics` provider schema (blocks `cursor` and candidate arrays), the
  live Night birth path (parent/donor EPDs are never written to the offspring
  ledger), manual `parturition`/`assist_birth` resetting herd age, and the
  advertised `cosynch` protocol id not matching the engine key.
- **Economic result: not re-probed.** Source arithmetic shows the one-year
  economics are not established and are likely negative for an embryo-transfer
  programme (250,000 c per attempt against ~112,000 c of added book NAV per
  calf). Multi-year genetic gain depends on fixes to the offspring ledger and
  the transfer cap; a fixed-seed 365-day probe is still required.

## Fixed evidence frame (declared, not probed)

| Field | Value | Source |
|---|---|---|
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Livestock detail | `individual` (fixed) | `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Opening scenario | canonical opening: cash 10,000,000 c, one field, ONE herd `H-001` = 60 layers; no breeding herd, no genetics ledger | `src/farmbench/engine/scenario.ts#LIVESTOCK` |
| Horizon | 365 days / 1,460 ticks | prompt |
| Seed | no fixed-seed dispatcher probe was run (no operator authorization) | — |

## Evidence classes

- **source-verified** — symbol and logic read in the current tree; the primary
  basis for every claim in this report.
- **committed-artifact** — checked-in report/artifact, not used as current proof.
- **runtime-probed** — none (no dispatcher probe authorized).
- **historical** — prior finding ids referenced only for continuity.

## Pre-remediation stage results (2026-12-29, preserved)

| Stage | Technical verdict | Economic verdict |
|---|---|---|
| [1. Orientation](stage-1-orientation.md) | Partially functional — `get_genetics` schema blocks paging; opening is layer-only | n/a |
| [2. Mate selection](stage-2-mate-selection.md) | Partially functional — ledger/caller EPD authority works; schema parity and sire entry gaps | not re-probed |
| [3. Breeding windows](stage-3-breeding-windows.md) | Partially functional — windows/Night gestation work; `parturition` resets age; `method` unadvertised | not re-probed |
| [4. Assisted reproduction](stage-4-assisted-reproduction.md) | Partially functional — protocols/transfer execute; id mismatch, durable cap, donor inheritance on Night | not re-probed |
| [5. Culling](stage-5-culling.md) | Partially functional — shared sale gate across all outlets; genetics premium missing on live sale | not re-probed |
| [6. Ledger bounds](stage-6-ledger-bounds.md) | Partially functional — cap/dedupe/invariants hold; `cursor` unreachable; yearless newborn ids | n/a |
| [7. Profit](stage-7-profit.md) | Partially functional — cost/settlement trace clean; 365-day settlement not viable | not re-probed |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-mate-selection.md](stage-2-mate-selection.md)
- [stage-3-breeding-windows.md](stage-3-breeding-windows.md)
- [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md)
- [stage-5-culling.md](stage-5-culling.md)
- [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md)
- [stage-7-profit.md](stage-7-profit.md)

## Top findings

1. **F-BG-01 (High)** — `get_genetics` hand-written schema rejects `cursor` (and
   replacement-rate inputs) and types `sires`/`dams` as numbers, so stage-6
   paging and caller candidate arrays are unreachable through the provider
   surface.
2. **F-BG-02 (High)** — the live Night calving path (`advanceHerdDetail`) calls
   `calveAnimals` without the genetics ledger or the ET donor stamp; offspring
   records get no parental EPD/inbreeding and the ET donor stamp is discarded.
3. **F-BG-03 (High)** — `parturition` and `assist_birth` set the dam herd's
   `daysSinceBirth` to 0, resetting herd age and blocking rebreeding for 450
   days.
4. **F-BG-04 (Medium)** — docs/tool description advertise `cosynch`; the engine
   key is `co_synch` and no read publishes the protocol catalogue.
5. **F-BG-05 (Medium)** — exported `manage_livestock` schema omits `method`
   (and `sireId`/`heatDetection`/`nitrogenTankLevelPct`/`breedingSpecies`), and
   the description/`MANAGE_LIVESTOCK_ACTIONS` omit `genetics`, `mating_plan`,
   `auction` and `processor_delivery`.
6. **F-BG-06 (Medium)** — embryo transfers are capped at 8 for the lifetime of
   the run with no archival/pruning; after 8 the ET capability is dead.
7. **F-BG-07 (Medium)** — newborn animal/genetics ids (`<herd>-NB<day>-<n>`)
   omit the year, so a later-year calf collides and either replaces the record
   or trips the duplicate-animal invariant.
8. **F-BG-08 (Medium)** — `geneticsBookValueAdjustment` is applied at auction,
   processor delivery and dairy milk only; live sale and `cull_livestock` ignore
   it (outlet value parity gap).

## Method

- Read the required `lat.md/` pages, root `README.md` and `CHANGELOG.md`.
- Verified each cited symbol against current source, then traced
  registry → schema → validation → handler → engine mutation → Night/scheduler
  → persisted state/invariants → observation → ledger/NAV.
- No source, tests, catalogues, configuration or `lat.md/` files were modified.
- No dispatcher probe was run, so no `runtime-probed` claim is made.

## Implementation status (2026-12-30)

**Final verdict: implemented and verified.** All thirteen findings
(F-BG-01 .. F-BG-13) are fixed in the current tree and covered by positive and
negative regressions in
`tests/unit/agent-readiness-v6-breeding-genetics.test.ts` plus the existing
`advanced-reproduction`, `w4-genetics`, `w3-schema` and
`herd-value-and-cap-fixes` suites. The stage-level verdicts above record the
pre-fix audit state and are preserved as evidence.

| Id | Status |
|---|---|
| F-BG-01 | Implemented and verified |
| F-BG-02 | Implemented and verified |
| F-BG-03 | Implemented and verified |
| F-BG-04 | Implemented and verified |
| F-BG-05 | Implemented and verified |
| F-BG-06 | Implemented and verified |
| F-BG-07 | Implemented and verified |
| F-BG-08 | Implemented and verified |
| F-BG-09 | Implemented and verified |
| F-BG-10 | Implemented and verified |
| F-BG-11 | Implemented and verified |
| F-BG-12 | Implemented and verified |
| F-BG-13 | Implemented and verified |

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
for the per-finding files, symbols, tests and intentional behaviour changes.
