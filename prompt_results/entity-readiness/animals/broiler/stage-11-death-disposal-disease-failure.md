# Stage 11 — Death, disposal and disease failure

**Stage verdict:** Partially functional. Mortality, death movements, disposal clock and depopulation/indemnity are live and gated; HPAI-specific control zone and natural occurrence are not.

## What the stage must do

Normal mortality 0.0007/day; routine mortality removes birds; HPAI/predation/disease can end a batch; depopulation removes the whole batch, applies a 6.2-mile control zone and pays indemnity once; `assertStateInvariants` prevents a dead/depopulated bird remaining saleable or sold twice; rejection codes specific and non-destructive; a withdrawn/diseased batch cannot be rerouted to a live outlet.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Broiler daily mortality 0.0007 (×1.3 near market) | `livestock-health.ts:232-243` | source-verified |
| Mortality removes head + death movement + value write-down | `livestock-tick.ts:1174-1187`; `livestock.ts:254-317`; `livestock-value.ts#applyMortalityWriteDown` | source-verified |
| Predation kills post death movements | `predation.ts#advancePredationNight`; `labor-system.ts:600` | source-verified |
| Depopulation removes head/value, indemnity 50% once per removed value | `livestock-reportable.ts:182-231`; `registry-livestock-followups.ts:453-529` | source-verified |
| 6.2-mile control zone constant, no consumer | `calibrated-livestock.ts:392-396` | source-verified (gap) |
| HPAI not in natural disease roll, caller-declared | `livestock-disease.ts:13-18`; `registry-livestock-followups.ts:366-434` | source-verified |
| Sale gate blocks quarantined/dead/withdrawn across outlets | `livestock-sale-gate.ts:236-337`; `livestock-cohorts.ts:1330-1352` | source-verified |
| Runtime invariant proof of no double-sale | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `manage_livestock action:depopulate` (reason, head/headCount), `report_disease` (pathogen, standstillDays, severity), `standstill_status`, `husbandry_task task:dispose`, `manage_predation action:install/dispose`, `manage_livestock action:movement` (certificateId). Schemas generated; aliases `head`→`headCount`, `standstill_days`, `certificate_id`.

**Registration / availability predicate.** All alias-routed through `manage_livestock`/`husbandry_task`/`manage_predation`, each a single registry entry with `available: state.livestock.length > 0`; no duplicate registrations.

**Handler.** `settleMortality` (`livestock-tick-helpers.ts`) and `updateLivestock` (`livestock.ts:254-260`) remove head; `appendHerdMovement` with `kind:'death'` (`livestock-tick.ts:1177-1187`); `depopulateFollowup` (`followups.ts:453-529`) computes `depopulationPlan` and removes head/value; `reportDiseaseFollowup` (`:366-434`) issues standstill; `disposalClock` (`livestock-husbandry.ts:1110-1170`) prices late disposal.

**Engine mutation.** `herd.head` decreases, `herd.valueCents` written down proportionally; full depop splices the herd out of `state.livestock` (`followups.ts:473-475`). `herd.disease` quarantined flag set on report (`livestock-reportable.ts:119-124`). Depop notice `DEPOPULATION_ORDER` (`:515-528`).

**Scheduler / Night caller.** Mortality and death movements occur in the livestock tick (four phases/day). `advancePredationNight` (`labor-system.ts:600`) posts kill events. `advanceDisposalCompounding` runs at Night only under `realism_v1`/opt-in (`livestock-husbandry.ts:1266-1364`).

**Persisted state + invariants.** `assertStateInvariants` (`invariants.ts:89`) runs `assertLivestock`, `assertPoultryState`, `assertPredationState`, `assertLedgerBalanced` (`:116-118,698`). `herd.movements` bounded 256 with unique ids and enum kinds (`invariants-livestock.ts:123-165`). `saleGateForHerd` rejects dead individuals (`livestock-cohorts.ts:1330-1343`) and quarantined herds (`:1344-1352`).

**Observation / alert.** `standstillStatus`/`get_herd_status` expose pathogen/days; `herd:attrition_risk` alert (`observe-alerts.ts:1099-1107`); `biosecurity:standstill` (`:1309-1315`); `DEPOPULATION_ORDER`/`STANDSTILL_ORDER` notices.

**Ledger / NAV settlement.** Indemnity `{cash debit, gov_payments credit}` (`:482-500`) balanced by ledger invariant; late-disposal fines `{fines debit, cash credit}`; mortality value write-down lowers herd NAV through `livestockNavValueCents` head ratio (`zone-observability.ts:318-323`). No revenue from a dead/depopulated bird.

**Exact source symbols.** `cohortDailyMortalityRate` `livestock-health.ts:232`; `settleMortality` `livestock-tick-helpers.ts`; `depopulationPlan` `livestock-reportable.ts:182`; `repopulate` n/a; `orderStandstill` `livestock-reportable.ts:101`; `disposalClock` `livestock-husbandry.ts:1110`; `assertStateInvariants` `invariants.ts:89`; `saleGateForHerd` `livestock-cohorts.ts:1298`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed / Settled:** pass — mortality and depop mutate state and ledger; shared sale gate prevents reroute.
- **Effective:** partial — depop/indemnity real; 6.2-mile zone not applied, HPAI caller-declared (BR-09).
- **Observable/recoverable:** pass. **Repeatable/economical:** pass (source); runtime not re-probed.

## Findings touching this stage

BR-09 (Medium). See `findings-and-fixes.md`.
