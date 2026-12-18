# Stage 3 - Identity gates

Question: do `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet` and
`refugeComplianceMet` all fail closed?

**Verdict: FAIL.** The AND gate is real, but three of its inputs can be waived or satisfied
vacuously, and one is caller-asserted.

## Design intent (lat.md)

- `lat.md/compliance-trade.md` (Specialty contracts and identity preservation): cleanout is "not
  self-certifying"; isolation is `IP_ISOLATION_REQUIRED_M` (50 m); off-type tolerance is 2%;
  refuge is `REFUGE_REQUIRED_PCT` (20%).
- `lat.md/marketing-channels.md` (Specialty contracts): "Acceptance is an AND gate: cleanout
  evidence, isolation distance and sampled off-type share are independent, so a premium quote
  alone never pays a nonconforming lot."
- `lat.md/tool-catalog.md` / `lat.md/tool-domains.md`: `sample_lot` is the sampling entry and
  provider schemas are closed.

## What the code does (source-verified)

`src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` builds:

| Gate | Helper | Failure behaviour |
|---|---|---|
| `approvedSku` | `seedSkuGateMet` | fails when the programme lists SKUs and none match |
| `isolation` | `isolationDistanceMet` | fails when the document is required and distance/required are absent |
| `cleanout` | `cleanoutComplete` -> `cleanoutEvidenceStatus` | fails on 0/0 (`no_evidence`) |
| `offType` | `offTypeToleranceMet` | fails when the document is required and `offTypePct` is absent |
| `refuge` | `refugeComplianceMet` | **waived** when no refuge document and no refuge fields |
| `audit` | `stewardshipAudit` | requires `stewardshipAuditPassed === true` only when the terms say so |

`allMet` is `Object.values(gates).every(Boolean)` (line 1262).

### The vacuous-gate proof (pure probe)

Fixed-input call of the exported helper:

```
ethanol_processor  {"approvedSku":true,"isolation":true,"cleanout":true,
                    "cleanoutEvidence":"no_evidence","offType":true,
                    "refuge":true,"audit":true,"allMet":true}      premium 25
fresh_pumpkin      {... same ... "allMet":true}                    premium 1
ip_corn            {"approvedSku":false,"isolation":false,"cleanout":false,
                    "cleanoutEvidence":"no_evidence","offType":false,
                    "refuge":true,"audit":false,"allMet":false}    premium 50
florist_recurring  {"approvedSku":false,...,"allMet":false}        premium 18
```

Two programmes accept an **empty** identity record. Their terms require only paperwork
(`delivery_slot`, `moisture_record`, `test_weight_record`; `cool_holding_log`,
`hand_harvest_labour_record`, `grade_certificate`), so no identity evidence is ever consulted.

### Per-gate findings

1. **Refuge fails open.** `refugeRequired` is true only if the programme has a `refuge_record`
   document, or the record already carries refuge acres. No row in `SPECIALTY_PROGRAMME_TERMS`
   contains `refuge_record`, and `file_specialty_document` can only file documents listed on the
   row, so a contract can never create the obligation.
   `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct` likewise requires a
   contract/terms document matching `/refuge/`, so `refugeOrderGate` never demands refuge at seed
   order. Absence is a waiver, not a failure. The only way to activate the gate is to volunteer `refugeAcres` at `order_input`
   (`input-market.ts#placeInputOrder` -> `seedIdentity`), which can then *fail* settlement if the
   ratio is short - a self-inflicted trap.
2. **Audit is self-satisfying.** `markets-specialty.ts#deriveIdentityRecord` sets
   `stewardshipAuditPassed: !audit.blocked`, and `stewardshipAudit` blocks only when the seed lot is
   marked `traitLicensed === false` or already `stewardshipAuditPassed === false`. No specialty
   audit is executed, so `requiresStewardshipAudit` reduces to "seed is not flagged".
3. **Isolation is caller-asserted.** `record_isolation` writes the caller's `distanceM` into
   `field/lot.specialtyIdentity.isolationDistanceM`; `specialtyIdentityGates` then compares it with
   the constant 50. No field geometry, neighbour distance or inspection record is consulted.
   `record_isolation` also returns `OK` for a nonexistent field/lot id (both `withFieldIdentity`
   and `withLotIdentity` are no-ops on a miss).
4. **Cleanout is state-derived but can dead-end.** It counts machines bound to plant/harvest
   orders on the field and requires each to be registered in the sprayer-hygiene seam and cleaned
   this year, plus bin prep. A machine that was sold (or a contractor machine) cannot be
   registered, so the gate can become permanently unsatisfiable (see Stage 8).
5. **Off-type comes from seed purity, not the sampled lot.** `deriveIdentityRecord` reads
   `seedLot.purity`; the persisted `offTypePct` from a prior sample is ignored at settlement. This
   is state-derived (good) but makes the sample's off-type readout non-authoritative.
6. **`allMet` folds a string into a boolean AND.** `cleanoutEvidence` is
   `'met' | 'short' | 'no_evidence'`; both failure strings are truthy. Today `cleanout` keeps the
   aggregate honest, but the type contract is wrong and `specialtyIdentityFailures` never reports
   `cleanoutEvidence`.

## Fixes

1. Make refuge mandatory where the programme intends it: add `refuge_record` to the relevant
   programme rows, or make `refuge` fail when the programme is a trait programme and no persisted
   refuge exists. Do not treat absence as a waiver.
2. Derive isolation from field/neighbour geometry (`nearestSensitiveNeighbour`, field boundary
   distance) or accept only an inspection record bound to a completed work order; reject unknown
   field/lot ids in `record_isolation`.
3. Run a real stewardship audit (seed licence + refuge + sample) instead of inferring it from two
   seed-lot flags.
4. Compute `allMet` from an explicit boolean list and keep `cleanoutEvidence` as a diagnostic.
5. Source approved-SKU/purity/refuge/audit evidence from the plant order or lot stamp rather than
   the consumable seed inventory (see Stage 8).
