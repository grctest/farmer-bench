# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | `buy_machine` / `lease_machine` balanced postings (stage 2). |
| Operating cost | Diesel at delivered price (`fuelConsumptionPosting`, `machinery.ts:1406-1436`); wear/service (`applyMachineWear`, `runScheduledMaintenance`); repair (`machineRepairQuote`); lay-up 8,500¢/machine-year. |
| Revenue channel | Avoided stone dockage at harvest (`crop-completion-harvest.ts:690-710`, `:1315`), avoided harvester stone strike (`:269-315`), avoided NAV drag (`scoring.ts:644-655`). |
| Persistence across years | `state.machinery.machines` persists condition/hours/service stamps; `field.stoneLoad` persists on the field; lease expiry and lay-up year stamps roll with `state.clock.yearIndex`. |
| Invariants | `assertStateInvariants` on post-invoke state; `invokeBatch` rollback. |
| Repeat pass | `stone_pick` removes one class per pass; the ceiling gate stops further passes at or below the crop ceiling (`registry-work-orders.ts:516-529`). |
| Evidence class | source-verified for the paths; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

For a stone-sensitive crop, the marginal benefit of one pass is

`(stoneBruiseDockagePct(load) − stoneBruiseDockagePct(load−1)) ×
stoneDockageSensitivityForCrop(crop) × crop value per acre`

plus avoided strike probability × repair, plus the NAV sub-bucket delta. The
variable cost is `(burn L/h ÷ 3 ac/h) × delivered ¢/L` plus wear/service
amortisation, plus the 3% stand-yield reduction if the pass tramples a young
stand. Break-even acres = `capital ÷ (benefit per acre − variable cost per
acre)`. The source supplies every factor; only a seeded run supplies the
weather, prices and field loads that make it a number.

## Assessment

The source establishes the mechanics and the persistence seams, but the brief
requires a fixed-seed 365-day reconciliation and a second-season repeat. Neither
was executed (no test suite, no dispatcher probe, no provider). Generic
reference profitability and one seed are explicitly not accepted as proof, so
economic viability stays **not established**. Technical support is established
stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with a recorded seed, ruleset, scenario and horizon to
  price the picker against the dockage it avoids.
- Needs a second season to prove condition, hours, service and stone memory
  survive the year boundary in practice rather than only in source.
