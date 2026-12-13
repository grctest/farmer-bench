# Stage 6 - Spring build: do survivors drive honey flow and contracts?

Verdict: **WORKS** with a weak link.

## Evidence

- Survivors at day 365 keep their population, health and stores; each is stamped
  with `winterLossAppliedYearIndex` and the farm-wide `springSurvivors`
  (`bees.ts` 1618-1622).
- On day 60 night the spring feed deficit is assessed against the survivors
  (`bees-winter-storage.ts` 56-70), and the nectar season then begins at day 60
  (`bees.ts` 1093-1095), so surviving colonies immediately earn honey flow.
- Pollination offers count live colonies (`registry-apiary-contracts.ts`
  161-167) and contracts reserve them (`bees.ts` 1088-1092), so stronger
  survivors improve both honey and contract capacity.
- Splits are allowed only with season recovery time left
  (`apiary-gates.ts` 116-123), so a spring split is the intended growth path.

## What is broken for an agent

- `springSurvivors` is a farm-wide count copied onto every survivor, and
  `deriveWinterRisk` treats `springSurvivors <= 0` as a risk factor
  (`bees.ts` 363-365). On any live colony the count is at least 1, so that
  factor can never fire; the readout has a dead branch. See F37-L1.
- Survivors receive no spring population or health recovery beyond the normal
  +1 health/tick below the mite gate and the queen recovery cap; a colony that
  barely survived winter starts spring at whatever population it retained.
  That is intentional but means winter severity carries straight into spring.

## Fix

- Replace the farm-wide marker with a per-colony survivor flag or drop it from
  `deriveWinterRisk` (F37-L1).
