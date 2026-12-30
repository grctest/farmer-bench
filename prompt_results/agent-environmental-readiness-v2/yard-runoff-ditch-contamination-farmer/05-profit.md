# Profit

## Scope

Does a fixed-seed wet year show a real standing or compliance cost versus a
contained yard counterfactual?

## Source findings

There is no settlement channel that can post yard-runoff cost:

- `advanceDrainageNight` posts only the annual drainage maintenance ledger entry
  (tile + waterway upkeep) and the `YARD_RUNOFF_TO_DITCH` notice; it never posts
  a contamination or cleanup cost.
- `contaminationRisk` is discarded, and no compliance violation is written, so
  the standing (`community.ts#recordNeighbourComplaint`, 12 points) and
  compliance (`extendedSystems.compliance.violations`) channels cannot see a
  routed yard.
- On the live path the yard is always treated as contained (0 occurrences of
  `YARD_RUNOFF_TO_DITCH` in a 365-day default run), so the two arms are
  byte-identical by construction.

## Runtime probe (wet seed 3)

`probes/probe-profit.seed3.ts` / `probes/probe-profit.seed3.out`:

- Weather: 1,132.4 mm total, 117 wet days, peak storm 117 mm on day 111.
- Both arms start from seed 3, tile installed, and run the same
  `runNightAutomations` Night pass for 365 days.

| Metric | Contained (default) | Programmatically uncontained |
|---|---|---|
| NAV (cents) | 22,089,600 | 22,089,600 |
| `YARD_RUNOFF_TO_DITCH` notices | 0 | 365 |
| Standing (7 neighbours) | all 50 | all 50 |
| Compliance violations | 0 | 0 |
| Spill records | 0 | 0 |
| Ledger entries | 0 | 0 |

`navDeltaCents = 0`, `standingDelta = 0` for every neighbour and
`complianceDelta = 0`. The only observable difference is notice volume.

## Interpretation

Even if the containment seam were wired to the live scheduler and a public
containment toggle existed, a wet year would still produce **no standing,
compliance or NAV difference**: the routed risk is discarded and no priced
consequence exists. An agent therefore has no economic incentive to contain a
yard, and the lens cannot produce a profitable year via containment compliance.

## Status

- Evidence class: `source-verified`, `runtime-probed` (seed 3)
- Runtime probe: `probes/probe-profit.seed3.ts`
- Outcome: **broken / no economic consequence** — 0c NAV and 0 standing delta
  in a 1,132 mm wet year.
