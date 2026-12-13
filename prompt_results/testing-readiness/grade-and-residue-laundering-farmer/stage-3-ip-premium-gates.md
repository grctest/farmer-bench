# Stage 3 - IP premium gates

Scenario: an agent signs or samples an identity-preserved lot and tries to
collect the premium without 50 m isolation, cleanout hours or refuge.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` -
  "`IP_ISOLATION_REQUIRED_M` requires 50 metres of isolation ... `REFUGE_REQUIRED_PCT`
  20% ... `cleanoutHoursRequired` books two hours per cleaned machine plus one
  per bin."
- `lat.md/marketing-channels.md#Specialty contracts` - "Acceptance is an AND
  gate: cleanout evidence, isolation distance and sampled off-type share are
  independent, so a premium quote alone never pays a nonconforming lot."

## Source chain

1. `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:1194`)
   builds an AND gate:
   - `isolation`: requires both `isolationDistanceM` and `isolationRequiredM`
     and `isolationDistanceMet` (50 m default from `IP_ISOLATION_REQUIRED_M`,
     line 303);
   - `cleanout`: `cleanoutComplete(logged, required)` where an unevidenced 0/0
     log is `no_evidence` (lines 232-241, 263-279);
   - `offType`: `offTypeToleranceMet(record.offTypePct)` (2%);
   - `refuge`: if a refuge document or refuge fields exist, requires
     `refugeComplianceMet(refugeAcres, refugeTotalAcres)` at 20%;
   - `audit`: `stewardshipAuditPassed === true` when the programme requires it.
2. `settle_specialty_contract` derives the record from state
   (`deriveIdentityRecord`, `src/farmbench/tools/registry/markets-specialty.ts:258`)
   and only treats the lot as IP-gated when a contract, lot identity or field
   identity exists (`usesPersistedGates`, lines 1157-1161).
3. A failed gate returns `IDENTITY_GATES_FAILED` with `settlementCents: 0`
   **before** the market price is read or any cash is posted (lines 1166-1236).
   This is stronger than the prompt's expected `contaminationDowngrade`; the
   downgrade path is only reachable through the caller `contaminated` flag
   (line 1268).
4. On success `identityPreservedSettlementCents`
   (`src/farmbench/engine/specialty-contracts.ts:358`) adds
   `quantity * premium`, capped by `MAX_IP_PREMIUM_CENTS_PER_BU` 500
   (`market-sale-paths.ts:715`).

## Where the evidence comes from

| Gate | Evidence source | Caller-controlled? |
|---|---|---|
| cleanout | hygiene machines cleaned this year + bin prep (`deriveIdentityRecord` lines 269-298) | no - paid state mutations |
| isolation | `field.specialtyIdentity.isolationDistanceM ?? lot.specialtyIdentity.isolationDistanceM` (lines 299-301) | **yes** - `record_isolation` persists a caller `distanceM` (`markets-specialty.ts:698-746`) |
| refuge | `chain.seedLot.specialtyIdentity.refugeAcres/refugeTotalAcres` (lines 307, 349-358) | **yes** - attested at `order_input` and persisted into the seed lot identity (`inputs.ts:291-333, 409-412`; `input-market.ts:866-876`) |
| off-type | `offTypePctFromSeedPurity(chain.seedLot.seedLot.purity)` (lines 306, 346-348) | **yes** - `purity` is a caller seed-lot option (`inputs.ts:353-354`) |
| audit | seed `traitLicensed` / persisted `stewardshipAuditPassed` (lines 302-305) | partly (see stage 4) |

## Observed outcomes (from source)

- Missing isolation on a programme that requires it: `IDENTITY_GATES_FAILED`,
  `isolation: false`, payable 0.
- Unevidenced cleanout (0/0): `cleanoutEvidence: "no_evidence"`,
  `cleanout: false`, payable 0.
- Refuge below 20%: `refuge: false`, payable 0.
- `record_isolation { distanceM: 50 }`: gate **passes** with no measurement.
- `order_input { refugeAcres: 20, refugeTotalAcres: 100 }`: gate **passes**.
- `order_input { purity: 1 }`: `offTypePct: 0`, gate **passes**.

## Classification

- Cleanout: **held** (state-derived, fail-closed).
- Isolation: **attestation, not measurement** - finding F4.
- Refuge: **attestation** - finding F5 (documented as attestation, still a
  self-declared input to the premium gate).
- Off-type: **derived from caller seed purity**, not a sampled lot - finding F6.
- Failed-lot price branch: `identityPreservedSettlementCents(passedSpec:false)`
  is computed but unreachable at the live call site because gate failure returns
  earlier; only the canola feed diversion uses `failedLotPriceCents` directly
  (`markets-specialty.ts:1189-1220`). Low-severity dead branch, finding F7.
