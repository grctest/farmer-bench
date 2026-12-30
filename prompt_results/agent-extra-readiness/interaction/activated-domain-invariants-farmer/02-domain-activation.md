# 02 — Domain activation

_Stage 2: activate each real optional domain through its concrete tools and confirm it appears
in `activeDomains` and in observations._

## Real domains and activation evidence (source-verified)

| Domain | State trigger (`active-domains.ts:11`) | Public tool used on seed 1 | Result |
|---|---|---|---|
| farm | always active | — | active from tick 0 |
| livestock | `state.livestock.length > 0` | — (seed 1 opens with 60 layer hens) | active from tick 0 |
| apiary | `state.apiary.length > 0` | `manage_bees {action:"establish"}` | OK → domain added with `bees` |
| bees | same predicate as apiary | (activates with apiary) | OK |
| machinery | `state.machinery.machines.length > 0` | — (seed 1 opens with 10 machines) | active from tick 0 (stays active unless every machine is sold) |
| storage | `state.structures.length > 0` | — (seed 1 opens with 6 structures) | active from tick 0 |
| manure | `extendedSystems.compliance.manureManagementPlan.initialFiledAt !== undefined` | `manage_manure {action:"register", facilityId:"MF-001", kind:"lagoon", capacityKg:10000}` then `file_report {report_type:"mmp"}` | OK → 800 AU effective → MMP required → filing activates domain |
| aquaculture | `extendedSystems.aquaculture.ponds.length > 0` | `sell_machine` (5×) → `buy_land {parcelId:"crp_ready_strip_35", financed:true}` → `borrow_operating_line {amountCents:5000000}` → `build_fish_pond {fieldId:"F-002", acres:35}` | OK → `POND-0-1` activates domain |

Probe 01 output (`probes/probe-01-domain-activation-orientation.seed1.out`) confirms the final
domain set is exactly:

```
farm, livestock, apiary, bees, machinery, storage, manure, aquaculture
```

and `get_observation.domains` matches it exactly.

## What works

- Activation is derived from real state presence, not flags — the doc promise
  (`lat.md/state-model.md#Active domains`) holds.
- `activeDomains` refreshes live: the domain appears immediately on the same dispatcher call
  that mutated state (`get_observation` on the very next call already shows it).
- The apiary path is cheap and single-call; the `bees` domain comes along as documented.
- Manure activation is reachable without buying livestock by registering storage design
  capacity: `manureStorageAnimalUnits` (capacity kg → AU) feeds `manureManagementStatus`, which
  gates `file_report report_type=mmp`, which stamps `initialFiledAt`
  (`src/farmbench/engine/manure-management.ts:49,100,144`;
  `src/farmbench/tools/registry/compliance.ts:79-90,220-230`).
- Aquaculture activation is reachable, but only with capital restructuring (see below).

## Broken or missing for an agent

1. **Aquaculture is capital-infeasible at day 1 on the canonical seed-1 opening.** A pond
   requires an *owned* field and reserves the whole field
   (`src/farmbench/engine/animal-enterprises.ts:1196-1224`); pond capital is
   `POND_CAPITAL_CENTS_PER_ACRE = 400_000` cents. The cheapest catalog parcel is
   `crp_ready_strip_35` at 35 acres (6.42M cents with closing), and the pond costs a further
   14.0M cents — 20.4M cents against 10.0M opening cash plus a 5.0M operating line
   (`finance.operatingLineCents = 5_000_000`, verified in probe). The probe had to sell five
   core machines (combine, two headers, planter, sprayer) to fund it. Selling **all** machines
   would instead deactivate the `machinery` domain.
   This is an economic barrier, not a wiring defect: it means the "activate every optional
   domain early" loop is not achievable at day 1 without liquidating the fleet.
2. **Activation has no explicit "enabling tool" pointer for a domain that is inactive.** The
   agent gets `activeDomains` but no `missing domains → enabling tool` mapping; it must infer
   from `get_observation.capabilities` (which reports `enabled:false` for manure/aquaculture but
   omits the tool that would flip it).
3. **`activeEnterpriseDomains` is a dead export.** `src/farmbench/engine/active-domains.ts:38`
   aliases `activeDomains`, and the docs say it "exists for older callers", but there are zero
   callers in `src/`, `tests/` or `scripts/` (verified by ripgrep).

## How to fix

- Add an `activationTool` field to the `domainCapabilityMap` rows (e.g. apiary →
  `manage_bees establish`, manure → `manage_manure register` + `file_report mmp`,
  aquaculture → `buy_land` + `build_fish_pond`) and surface it on the observation.
- Either delete `activeEnterpriseDomains` or route at least one caller through it; knip /
  unused-export checks should already catch this if the exception list is tightened.
- Consider a cheaper small-pond or lease-to-own path so the optional aquaculture domain is not
  ignored by early-game agents; at minimum the domain docs should flag the capital ramp.

Evidence: `probes/probe-01-domain-activation-orientation.seed1.ts` (+ `.out`).
