# Stage 3 — Identity and variety

`specialtyIdentityGates` and `deriveIdentityRecord` must rebuild variety identity from lot state so a caller-supplied variety or mark cannot pass the gate. The mechanism is state-derived and caller-forge closed; no flower variety exists to lock.

## What works

- `deriveIdentityRecord(state, lot, programmeId)` (`markets-specialty.ts:269-364`) resolves the seed chain from plant/harvest work orders (`:255-292`), machine cleanout from persisted hygiene records (`:293-300`), bin prep from structures (`:301-309`), measured isolation from field or lot state (`:310-312`), off-type from seed purity (`:317,346-348`) and stewardship audit from the saved-trait flag (`:313-316,359`). Caller identity marks are not read.
- `specialtyIdentityGates` (`specialty-contracts.ts:971-1026`) applies each gate only when its document is in the programme and fails closed when evidence is missing (`:983-1015`); `specialtyIdentityFailures` (`:1028-1034`) names the failed gates.
- The settle tool re-derives identity at `markets-specialty.ts:1048-1055` and echoes caller `passedSpec`, `cleanoutHoursLogged`, `offTypePct`, `isolationDistanceM` and `ipPremiumCentsPerBu` into `ignoredArgs` at `:1231-1242`.
- `record_isolation` (`markets-specialty.ts:671`) and `sample_lot` (`:598`) persist field/lot evidence through `withFieldIdentity`/`withLotIdentity` (`:650-653`), so the gate reads state a caller cannot overwrite at sale.

## What is broken or missing for an AI agent

- `SpecialtyIdentityRecord` (`specialty-contracts.ts:936-952`) has no `varietyId`; approved identity is keyed to `approvedSkuId` and seed traits, so there is no way to lock a flower cultivar through grading and handling.
- `sampleId`, `sampledYearIndex` and `sampledDay` are generated from the current clock at `markets-specialty.ts:360-362`, not copied from the filed `sample_lot` record; a settle call effectively re-samples the lot, so the gate does not prove a *delivery-time* sample (F-04).
- Because no florist programme exists, `specialtyIdentityGates` throws for the only programme id the persona would pass (`:978-980`).
- `cleanoutComplete` (`specialty-contracts.ts:246-250`) reads logged/required hours from the derived record; with no flower handling bench there is no cleanout evidence source.

## How to fix

1. Add `varietyId` to `SpecialtyIdentityRecord` (`:936-952`), validate it against the programme's `approvedVarietyIds` in `specialtyIdentityGates` (`:971-1026`) and carry it through `deriveIdentityRecord` (`markets-specialty.ts:269-364`).
2. Source `sampleId`/`sampledYearIndex`/`sampledDay` from the persisted `sample_lot` record instead of the settle clock (`markets-specialty.ts:360-362`).
3. Add the florist programme so the gate can be evaluated at all.

## Evidence

- `src/farmbench/tools/registry/markets-specialty.ts:255-364,598,650-653,671,1048-1055,1231-1242`; `engine/specialty-contracts.ts:936-952,971-1034,246-250`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sample_lot', { lotId: '<bunch-lot>', variety: 'wrong', programmeId: 'florist_recurring' })` followed by `settle_specialty_contract`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: unknown-programme throw before gate evaluation. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
