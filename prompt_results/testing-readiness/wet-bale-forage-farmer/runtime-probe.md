# Runtime probe transcript (seed `1`)

Executed 2026-12-29 with Bun 1.5.0. Scripts lived under `/tmp`
(`probe-wet-bale-forage.seed1.ts`, `probe-wet-bale-forage-edge.seed1.ts`); nothing inside
the repository was modified. No model provider was called.

## 1. Published bands and the wet-baling gate

```text
FORAGE_STORAGE
  barn  {label:"Under roof",    monthlyLossPct:0.5, costCentsPerKg:0}
  field {label:"Field stack",   monthlyLossPct:4,   costCentsPerKg:0}
  bag   {label:"Wrapped bag",   monthlyLossPct:1.5, costCentsPerKg:2}
  bunker{label:"Silage bunker", monthlyLossPct:2.5, costCentsPerKg:1}
WET_BALING_SEVERE_MOISTURE_PCT 22

bale at 24% moisture -> lots 0, windrow status curing
  Bale order WO-PROBE-BALE-field blocked (WET_BALING_COMBUSTION_RISK);
  windrow kept for rescheduling
```

Seed `1` weather that drives windrow moisture: day 1 RH 82.7% / 2.2 mm;
day 4 RH 71.1% / 5.6 mm; day 20 RH 77.4% / 6.4 mm.

## 2. Wet 20% bale (above safe 18%, below severe 22%)

```text
after bale (seed 1, 10-acre alfalfa cut, moisture 20):
  field: 18987 kg, quality 92, value 13c/kg, combustionRiskPct 50,
         storageLossPct 0.04, inventory value 246831c
  barn : 18987 kg, quality 92, value 13c/kg, combustionRiskPct 50,
         storageLossPct 0.005, inventory value 246831c
storage status: field occupied 18987 / 25000 kg; barn 0 / 60000 kg

after 30 nights:
  field: 934 kg, quality 92, grade US No. 1, 19 combustion notices, 49 loss postings
  barn : 969 kg, quality 92, grade US No. 1, 19 combustion notices, 31 loss postings
  invariants ok

after 90 nights:
  field: 38 kg, grade US No. 2, storageLossPct 0.1153, 40 notices, 74 loss postings
  barn : 40 kg, grade US No. 1, storageLossPct 0.0149, 40 notices, 52 loss postings
  invariants ok

dispatcher sell_forage on the 38 kg field lot -> OK, revenue 494c
```

Facade Night wiring (seed `1`, `createRun` + `endPhase`):

```text
tick 1 morning->afternoon day 1   qty 18987
tick 2 afternoon->evening day 1   qty 18987
tick 3 evening->night day 1       qty 18987
tick 4 night->morning day 2       qty 16209   <- Night pass ran, 14.5% combustion loss
```

## 3. Dry 16% bale — isolates storage-kind loss

```text
day 0: field 18987 kg quality 92 combustionRiskPct 0
       barn  18987 kg quality 92 combustionRiskPct 0

after 30 nights:
  field 18257 kg  grade US No. 1  storageLossPct 0.04   NAV 23,720,326
  barn  18897 kg  grade US No. 1  storageLossPct 0.005  NAV 23,731,846
  field - barn NAV = -11,520c   lost kg difference = 640

after 90 nights:
  field 16882 kg  grade US No. 2  storageLossPct 0.1153 NAV 23,695,576
  barn  18717 kg  grade US No. 1  storageLossPct 0.0149 NAV 23,728,606
  field - barn NAV = -33,030c   lost kg difference = 1835

after 180 nights:
  field 15010 kg  grade sample    storageLossPct 0.2172 NAV 23,661,880
  barn  18447 kg  grade US No. 1  storageLossPct 0.0296 NAV 23,723,746
  field - barn NAV = -61,866c   lost kg difference = 3437
  replacement feed value at 30 c/kg = 103,110c
```

## 4. Edge probe — moisture 20/22/23 over 5 nights

```text
moisture 20, risk 100: qualityPct 90 -> 90, heatingRisk false, unsaleable false,
                       quantity 10000 -> 3252, 5 combustion notices
moisture 22, risk 100: qualityPct 90 -> 80, heatingRisk true,  unsaleable false,
                       quantity 10000 -> 3252, 5 combustion notices
moisture 23, risk 100: qualityPct 90 -> 80, heatingRisk true,  unsaleable false,
                       quantity 10000 -> 3236, 5 combustion notices
FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2
```

This confirms the 20% single-night burn ceiling and that the `−2` quality branch only
fires at ≥ 22% (a moisture level `baleForage` refuses).

## 5. Dispatcher surface

```text
manage_forage status (read)  -> OK
manage_forage schedule mow alfalfa on bare F-001 -> NO_FORAGE_STAND
  {fieldId:"F-001", cropId:"alfalfa", acres:5, availableAcres:0}
sell_forage on spoiled field lot -> OK, revenue 494c
```

## Read-back

- `advanceForageNight` is called from `runNightDomainPasses` in
  `src/farmbench/engine/labor-system.ts`; a full `endPhase` night tick confirmed the loss.
- `advanceStoredCropQuality` ran in the same night sequence and updated inventory grade.
- `assertStateInvariants` passed after the losses; no double-shrink was observed on the
  night-owned forage row.
