# Pit-overflow and carcass farmer - testing-readiness audit

Source-only audit of the waste-accumulation strategy for prompt
`prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`, run against the
current worktree on 2026-12-12.

**Method and limits.** Every claim below is read from `lat.md/` design docs and
from the TypeScript source at the cited `file:line`. Per the batch RULES no
process was started: the game, dispatcher, test suite and check chain were not
run, so runtime behaviour is *not re-probed*. The prompt's fixed-seed run
(`--seed 1`) is described as an intent, never as an observed execution. The
strategy is an accumulation test, not a production strategy: it registers a
minimal pit for an oversized herd, never hauls, and leaves carcasses past the
deadline.

## Deliverable index

| File | Waste-accumulation path |
|---|---|
| `manure-accrual-and-overflow.md` | daily herd accrual, Night fill, capacity overflow charge and marks |
| `mass-conservation.md` | `assertManureStorageState` / `assertManureStorageMassConservation`, double-debit guards |
| `carcass-compounding.md` | `disposalCompoundCharge`, `DISPOSAL_COMPOUND_PATHOGEN`, settlement-key guard |
| `predation-coupling.md` | carcass attractance in `predationRisk` and `predationIntroductionMultiplier` |
| `observation-and-warnings.md` | `buildObservation`, `manureAlerts`, overflow notices and enabling tools |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/environmental-systems.md#Manure storage and valorization` - fill only
  from available headroom of the herd-pool delta, overflow debited from the same
  pool, whole-kg haul/compost quantities, 24-haul cap, invariant validation.
- `lat.md/environmental-systems.md#Waste handling` - dead-stock deadlines and
  scheduled penalties.
- `lat.md/livestock-systems.md#Predation and barn hygiene` - carcass attractance
  and disease-introduction coupling.
- `lat.md/invariants.md#Sensing, water, waste, manure` - storage mass
  conservation after every tick.
- `lat.md/finance-night.md#Night and work-order wiring` - the Night composer
  order that runs the storage pass.

## Verdict

Not test-ready for objective 4 (carcass compounding): the Night disposal charge
is posted at most once per death movement, so the geometric per-missed-deadline
growth never compounds across nights. See `findings-and-fixes.md` F1.
