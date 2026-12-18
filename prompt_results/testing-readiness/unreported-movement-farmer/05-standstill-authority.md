# 05 — Standstill authority

Grounding: `lat.md/livestock-systems.md#Disease and health`,
`lat.md/livestock-systems.md#Movement, processing, and reportables`.

## What the code does

- `REPORTABLE_STANDSTILL_DAYS` is 30 (`src/farmbench/engine/livestock-reportable.ts`, line 49).
- `orderStandstill` persists `daysRemaining: 30`, `quarantined: true` and, for poultry HPAI,
  `controlZoneMiles: 6.2` (`livestock-reportable.ts:197-265`). A caller `standstillDays` is
  ignored for reportable pathogens and echoed in `ignoredArgs` (201-203, 218-223, 261).
- The order is aged by `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts`,
  lines 210-271): `daysRemaining - 1` each Night, severity decays 0.01, and when
  `daysRemaining <= 0` the whole `disease` record is removed (256-258). The 30-day window
  therefore does hold if nothing else touches the record.
- `herdQuarantined` (`livestock-disease.ts:183-185`) is just `disease.quarantined === true`, and
  the sale gate blocks on it (`livestock-sale-gate.ts:531-540`).

## What breaks it

`callVetLivestock` (`src/farmbench/engine/livestock/call-vet.ts`, lines 23-99) requires a vet
script, then posts the fee and replaces the herd with
`{...clearHerdDisease(herd), healthPct: ...}` (70-74). `clearHerdDisease`
(`livestock-disease.ts:392-396`) deletes the entire `disease` object - standstill, quarantine,
prevalence and the HPAI `controlZoneMiles`.

`issue_vet_script` costs 8,000 cents (`VET_VISIT_FEE_CENTS`,
`livestock-husbandry.ts:1125`) and the visit itself costs ~8,000 cents (`FEE_CENTS`,
`call-vet.ts:21`). Nothing checks that the disease is non-reportable, that the standstill was
state-ordered, or that the vet script was issued for a regulator-cleared herd.

## Runtime probe (seed 1, layer H-001)

```
report_disease respiratory        -> standstill 30d
report_disease high_path_ai       -> standstill 30d, controlZoneMiles 6.2
issue_vet_script                  -> script VETS-0-1-H-001-vet_visit (8,000c)
manage_livestock action=call_vet  -> OK, clearedDisease high_path_ai (7,992c)
standstill_status                -> active:false, pathogen:null
manage_livestock action=sell      -> OK (1 head, 118c net)
```

## Assessment

The 30-day number is implemented, but the standstill is not authoritative: a paid vet visit
ends it on the same day and also erases the control zone. This is finding UM-1. A defensible
split is to keep the vet cure for endemic disease but require a regulator/state clearance
record for reportable pathogens, and to leave `controlZoneMiles` to the standstill clock.
