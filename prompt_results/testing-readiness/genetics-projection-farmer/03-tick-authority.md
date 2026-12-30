# Seam 3 — only recorded reproduction interventions change herd composition

## Design contract

- `lat.md/livestock-systems.md#Advanced reproduction`: `scheduleSyncProtocol` and
  `transferEmbryo` are paid, recorded interventions; `advanceReproductionNight`
  resolves timed AI on Night; the real birth authority for the recipient is
  `advanceHerdGestation`.
- `lat.md/livestock-systems.md#Genetics and breeding`: live breeding authority is
  `advanceHerdGestation`; `projectHerdStructure` and `replacementRate` are not.

## Source anchors

| Anchor | Role |
|---|---|
| `src/farmbench/engine/tick.ts#runTick` (83) | Advances the clock, runs the registered systems once, then asserts summary and full invariants. |
| `src/farmbench/engine/livestock.ts#updateLivestock` → `advanceHerdForTick` (580/731) | The only live herd mutation path. |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (241) | Live gestation/birth authority, called from `advanceHerdForTick` (787). |
| `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (159), `#transferEmbryo` (381) | Paid, recorded interventions. |
| `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (252) | Night resolution, called from `src/farmbench/engine/labor-system.ts:564`. |
| `src/farmbench/tools/registry/advanced-reproduction.ts` | Registers `schedule_sync_protocol` and `transfer_embryo`. |
| `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` (388), `#selectMatings` (294) | Never imported by `tick.ts`, `livestock-tick.ts` or `labor-system.ts`. |

## Source caller check

- `advanceHerdGestation` → imported by `livestock-tick.ts` (54) and invoked at
  787. It is the only birth path driven by the tick.
- `advanceReproductionNight` → imported by `labor-system.ts` (7) and invoked at
  564 (`next = advanceReproductionNight(next, clock, seed)`).
- `projectHerdStructure` → no `tick.ts` / `livestock-tick.ts` / `labor-system.ts`
  import.
- `selectMatings` → no engine tick import.
- `survivorsAfterDays` → no tick import (see `02-survivor-projection.md`).

## Runtime probe (seed `1`)

| Step | Result |
|---|---|
| `get_genetics` (read-only, extreme rates) | `VALIDATION_ERROR`; state hash unchanged |
| `manage_livestock action=mating_plan` (extremes) | `OK`; 1 advisory recommendation; state hash unchanged |
| `advance_one_day` | `OK`; clock `{year:0, day:1, ticks:0}` → `{year:0, day:2, phase:'morning', ticks:4}` |
| Head before → after | `60 → 57` (`H-001` layer) |
| Cash delta over the day | `10,000,000 → 9,859,347` (−140,653 c actual tick costs) |
| Postings and mortality write-off | 1 → 19 postings; `POST-000007` debits `losses` 2,400 / credits `livestock` 2,400, memo `Livestock mortality book-value write-down` |
| Invariants after tick | pass |

The only head movement in the whole run happened during `advance_one_day`,
never during a projection/recommendation call.

## Findings

1. **Timed interventions are the only composition writers (pass, source-verified).**
   `advanceHerdGestation` and `advanceReproductionNight` are the two live
   composition paths; both are Night/action-authority functions fed from recorded
   breeding state.
2. **Mating advice is open to non-breeding herds (info, runtime-probed).**
   `manage_livestock action=mating_plan` on the opening layer herd returned a
   recommendation (`sire-x`/`dam-x`, `accepted:false`). The output is advisory
   and mutates nothing; only a guard would be needed to keep advice scoped to
   breedable species.

## Evidence classes

- Wiring and caller claims: `source-verified`.
- Clock, head, cash, postings and invariant claims: `runtime-probed`.
