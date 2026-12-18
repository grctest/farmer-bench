# Stage 11 - Death, disposal and disease failure

Verdict: **Partially functional.** Normal mortality, book-value write-off, deadstock refusal,
disposal compounding, predation kills and explicit depopulation are all real. The disease
failure case is incomplete: a natural HPAI infection runs its 14 days and clears like a cold
instead of ending the flock, and the control zone disappears when the index herd is removed.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 11.1 | Baseline mortality is 0.0002/day | source-verified | `livestock-reserves.ts` `dailyMortality` base; `calibrated-livestock.ts:103-108` |
| 11.2 | Mortality removes head and settles a write-off | source-verified | `livestock-tick-helpers.ts:387-494` `settleMortality`; `livestock-value.ts` `livestockWriteOffEntries`; `livestock-tick.ts:1848-1865` death movement |
| 11.3 | Fractional deaths carry as a bounded debt | source-verified | `settleMortality` `mortalityDebt` (`livestock-tick-helpers.ts:469-487`) |
| 11.4 | Dead individuals cannot be sold | source-verified | Sale gate `DEADSTOCK_NOT_SALEABLE` (`livestock-sale-gate.ts:668-685`) |
| 11.5 | A dead or depopulated hen cannot be sold twice | source-verified | Sale gate runs before head removal; `saleGateForHerd` scopes to active tracked ids (`livestock-cohorts.ts:1760-1920`); `removeHead` deletes the herd at zero head (`animal-care.ts:250-255`) |
| 11.6 | The failure is observable with a specific, non-destructive rejection code | source-verified | `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:74-88`) and enabling tools (`124-137`) |
| 11.7 | HPAI depopulation removes the entire herd and pays indemnity | source-verified | `registry-livestock-followups.ts:552-685`; `livestock-reportable.ts:325-377` |
| 11.8 | Natural HPAI actually ends the flock | source-verified | `livestock-disease.ts:210-271` clears at `daysRemaining <= 0`; the natural draw sets 14 days (`324-336`) | **High finding LH-F1** |
| 11.9 | The 6.2-mile control zone survives the index herd's removal | source-verified | The zone lives on the index herd's `disease` (`livestock-sale-gate.ts:593-602`), and a depopulated herd is spliced from state (`followups.ts:601-606`) | **Medium finding LH-F1 note** |
| 11.10 | Predation removes birds and records a death movement | source-verified | `predation.ts` `advancePredationNight`; `applyFoxRaid` (`livestock-tick-helpers.ts:33-79`) |
| 11.11 | Undisposed dead stock compounds and raises disease risk | source-verified | `livestock-husbandry.ts` `disposalCompoundCharge`/`DISPOSAL_COMPOUND_CAP_CENTS`; gated on `enableDisposalCompounding` (`livestock-systems.md` doc, source `disposalCompoundingPreview`) | Confirmed, opt-in |
| 11.12 | Invariants run on the whole state | source-verified | `assertStateInvariants` (`state/invariants.ts:162-201`) calls `assertLivestock`, `assertPoultryState`, manure assertions |

## Trace

- **Public tools/actions** - `manage_livestock action:depopulate|dispose|inspect`,
  `husbandry_task` (dispose), `send_to_processing`, `cull_livestock`.
- **Registration/availability** - under `manage_livestock` (herd required) and the
  livestock domain.
- **Handler** - `depopulateFollowup` (`registry-livestock-followups.ts:552-685`); the
  mortality path is in the tick, not a tool.
- **Engine mutation** - `settleMortality`, `removeHeadAndValue`,
  `livestockWriteOffEntries`, `recordHerdMovementInState`.
- **Scheduler/Night caller** - the Night livestock tick (`advanceHerdForTick`), which is
  where mortality settles; `advanceHerdIncidentsNight` for fire/spill damage.
- **Persisted state and invariants** - herd head/value/movements, `tickMortalityDebt`,
  individuals' `status`; `assertLivestock`.
- **Observation/alert** - `HERD_ATTRITION`, `DEADSTOCK_NOT_SALEABLE`, `DEPOPULATION_ORDER`,
  `HERD_INFECTION`, clinical-sickness code.
- **Ledger/NAV settlement** - write-off entries for death and depopulation; indemnity for
  depopulation.
- **Exact source symbols** - `settleMortality`, `removeHeadAndValue`,
  `livestockWriteOffEntries`, `depopulationPlan`, `DEPOPULATION_INDEMNITY_RATE`,
  `insideControlZone`, `assertStateInvariants`.
- **Evidence class** - source-verified. No runtime probe.
