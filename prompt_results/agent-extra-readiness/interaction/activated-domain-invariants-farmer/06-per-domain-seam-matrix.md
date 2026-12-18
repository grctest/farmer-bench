# Stage 6 — Per-domain seam matrix

**Question (prompt §3.6):** for farm, livestock, apiary, bees, machinery,
storage, manure and aquaculture, record which have a validator, an opportunity
and a Night effect.

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Matrix

"Validator" = reachable from `assertStateInvariants` on a live caller.
"Opportunity" = a published `PROFIT_OPPORTUNITIES` lever that operates on the
active seam. "Standing automation" = a `AUTOMATION_RULE_KINDS`/asset pair inside
`runNightAutomations`. "Night tick" = a TickSystem/Night pass that mutates the
domain on a live night (may be outside `runNightAutomations`).

| Domain | Validator | Opportunity | Standing automation | Night tick |
|---|---|---|---|---|
| farm | YES — hub cross-cutting (`assertSoils`, `assertFieldChemicalState`, `assertCropStands`; `invariants.ts:188–190`) | YES — `crop`, `soil_test`, `precision`, sell levers (`profit-opportunities.ts:26–31, 106–116`) | YES — `irrigation_timer`, `frost_heater`, `overnight_work_continuation` on field/pivot assets | YES — scheduler/agronomy/finance/markets |
| livestock | YES — `assertLivestock`, `assertPoultryState`, `assertForageState`, `assertCareLedgers` (`invariants.ts:162–164, 197, 208`) | YES — `herd`, `dairy`, `poultry`, `wool`, `health`, `livestock_processing`, `sell_cull` | YES — `auto_feeder`, `set_milking`, `ventilation_controller`, `egg_collector` | YES — `createLivestockSystem` (`systems.ts:182–184`) |
| apiary | YES — `assertApiaryContracts` (`invariants.ts:165`) + colony fields in `assertLivestock` (`invariants-livestock.ts:566–613`) | YES — `bees`, `pollination_contract` | **NO** — no rule kind or asset | YES — `createApiarySystem` (`bees.ts:1052`, `systems.ts:185–186`, conditional on catalog option) |
| bees | YES — same apiary validator; **no own capability row** (`active-domains.ts:49–107`) | YES — `bees` (`manage_bees`) | **NO** | YES — same apiary system |
| machinery | YES — unique machine/operator ids, `assertMachineInstallSeam` (`invariants.ts:133, 1487`), `assertInfrastructureState` (:233) | **PARTIAL** — `bootstrap_machine` only buys a machine (:244–249); no lever keyed to an existing fleet | PARTIAL — `irrigation_controller` tunes a pivot only; no general fleet rule | YES — `createMachinerySystem` (`systems.ts:189–192`) |
| storage | YES — `assertStorageAssignments` (`invariants.ts:170`, bin prep/wet clock/capacity) | PARTIAL — `storage` lever keyed to inventory (`profit-opportunities.ts:709–710, 815–816`), not structures | YES — `grain_dryer_controller` (`overnight_work_continuation`) | YES — dryer asset effect + structure-wear/finance night |
| manure | YES — `assertManureStorageState`, `assertManureStorageMassConservation` (`invariants.ts:200–201`), MMP via `assertComplianceState` (:173) | **NO** — no manure id in the catalog or either coverage set (finding F1) | PARTIAL — `auto_scraper` requires capital + generic rule | YES — `advanceManureStorageNight` (`finance-system.ts:186`) |
| aquaculture | YES — `assertExpansionState` pond bounds (`invariants.ts:148`, `invariants-extra.ts:222–255`) | PARTIAL — `pond` lever rises only when ponds already exist (`:875–876`) | **NO** — no rule kind or asset | YES — `createAquacultureSystem` (`systems.ts:116–126, 141`) |

## What the matrix shows

- Every real domain has a validator and some Night mutation on the live tick.
- Three cells are outright empty for standing automation (apiary, bees,
  aquaculture) and one for opportunity (manure). Two more are partial
  (machinery, storage, aquaculture opportunities are keyed to the wrong or a
  weaker activation signal).
- Apiary and bees are one operational seam with two domain names
  (`active-domains.ts:16–18`), so "two rows covered" is not two independent
  implementations.

## Fix pointers

- Fill the empty opportunity cell for manure (F1) and the empty automation
  cells for apiary/bees/aquaculture (F2), or publish an explicit exemption
  table in `lat.md` and in `Observation` so the gaps are agent-visible rather
  than silently assumed covered.
- Distinguish "Night tick effect" from "standing automation rule" in the
  matrix; the prior report conflated them (see **Resolved since prior audit**
  in `findings-and-fixes.md`).
