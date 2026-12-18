# Stage 7 — Probe: in-spec vs out-of-spec lots under seed 1

## Method

The probe runs the real dispatcher with the fixed seed `1`:

```ts
const loaded  = await createRun({ seed: '1' });          // engine/facade.ts
const session = createSession({ ...loaded, state });      // runner/dispatcher.ts
const result  = await invokeTool(session, '<tool>', args); // same guard path as CLI --seed 1
const before  = accountBalanceCents(session.run.state.ledger, 'cash');
const after   = accountBalanceCents(session.run.state.ledger, 'cash');
```

`state` is the seed-1 opening farm plus one controlled barley lot (and, for the
specialty probe, a signed malting contract, a `seed-barley` seed lot, a completed
plant/harvest order pair and two cleaned machines in the sprayer-hygiene seam). The
fabricated objects only provide the situation; the tool handler, schema validation,
quality gates, pricing and ledger posting are the production code. No files were
written and no test runner was used.

## Probe A — `settle_elevator`

Lot: `barley`, 100 bu, grade `malting`, moisture 12, `germinationPct` 96,
`harvestReport {proteinPct: 11, germinationPct: 96, cumulativeDailyQuality: 0.9}`,
`storageStructureId: 'elevator'`.

| Variation | code | price | cash delta | maltingApplied |
|---|---|---|---|---|
| as above | OK | 600 c/bu | +60,000 c | true |
| grade `feed` (same in-band spec numbers) | OK | 546 c/bu | +54,600 c | true |
| grade `feed`, protein 14, germination 80 | OK | 356 c/bu | +35,600 c | true |
| as first row + caller `priceCentsPerBu: 99999`, `basisCentsPerBu: 5`, `premiumCentsPerBu: 7` | OK | 600 c/bu | +60,000 c | true |

The last row returned `ignoredArgs: ["priceCentsPerBu","basisCentsPerBu","premiumCentsPerBu"]`.
The second row is the defect: a feed grade pays the malting premium (396 + 150 = 546)
because the elevator branch checks only spec numbers, not grade or contract.

## Probe B — `settle_specialty_contract`

Setup differed from Probe A: a signed `malting_barley` contract with all five documents,
a seed lot `seed-barley` (purity 0.99, germination 96), a completed plant order and the
matching harvest order, and cleaned planter/combine records in `sprayerHygiene`.

| Variation | code | payable | maltingSpecsMet | grade | identity gates |
|---|---|---|---|---|---|
| protein 11, grade malting | OK | +60,000 c | true | malting | all met |
| protein 14, grade feed | OK | +35,600 c | false | feed | all met |

The response for the second row carried `maltingPriceCentsPerBu: 546` even though the lot
settled at 356 c/bu, and `settlementCents: 39600` in both rows while `payableCents` was
the posted figure. No `reason` field explained the failed spec.

A third specialty probe (signed contract, no seed chain / no cleanout evidence) returned
`IDENTITY_GATES_FAILED` with failed gates `approvedSku`, `cleanout`, `offType`,
`cleanoutEvidence: "no_evidence"` and enabling tool `sample_lot`, before the protein
claim was evaluated.

## Probe C — orientation reads

- `get_malting_n_guidance {}` → OK, `soilNSupplyLbAc: 20`, `nitrogenTiming: pre_plant`,
  `rateBandLbAc {min: 18, max: 176}`; `{fieldId:'F-001'}`, `{crop:'barley'}`,
  `{nitrogenTiming:'top_dress'}` and `{soilNSupplyLbAc:80}` each returned
  `VALIDATION_ERROR` ("must NOT have additional properties").
- `get_quality_schedule {cropId:'barley'}` → malting premium 150, malting grade discount 0,
  feed grade discount 0.12, contract fallback 0.8.
- `get_specialty_terms {programmeId:'malting_barley'}` → five documents, premium 150,
  delivery day 240, the 9-12.5% / 13.5% / 95% obligations.
- `get_observation` with one malting barley lot → `sales` keys `["credentials"]` only;
  `credentials.identityPreserved[0].premiumCentsPerBu` was 0 (150 after adding a top-level
  `programmeId` to the lot).

## Limits

This is not a full 365-day playthrough. The season-long question (does the malting premium
survive weather, storage and the harvest window) is answered by the committed
`docs/reference/scripted-year-baseline.json` artifact only insofar as its persona lanes
are real — and they are not malting lanes (`08-settlement-and-evidence.md`). The probe
proves the settlement mechanics and their cash delta; the season-long reachability of a
malting-grade harvest remains source-traced, not season-probed.
