# Stage 3 — Identity gates

The agent needs `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet` and `refugeComplianceMet` to all fail closed. **Mostly works:** isolation, cleanout and off-type are genuinely fail-closed with state-derived evidence; refuge still waives on missing acreage and off-type relies on seed-purity attestation.

## What works

- `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:760-810`) composes approved SKU, isolation, cleanout, off-type, refuge and audit into `allMet` (`:800-809`), using programme documents to decide which gates apply (`:770-771`). [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- Isolation fails closed when the programme requires an `isolation_record` but no measured distance is persisted (`:776-785`); `record_isolation` (`src/farmbench/tools/registry/markets-specialty.ts:626-692`) writes `isolationDistanceM`/`isolationRequiredM`, and `deriveIdentityRecord:291-293` reads it without defaulting to 50 m.
- Cleanout uses `cleanoutEvidenceStatus` (`:223-247`): 0 hours → `no_evidence`, so `cleanoutComplete` (`:242-247`) is false; logged hours come from real machine/bin prep records (`markets-specialty.ts:274-307`).
- Off-type fails closed when absent (`:791-793`); `offTypeToleranceMet` enforces the 2% band (`:272-287`). `stewardshipAudit` blocks saved trait seed (`:358-367`), with a real fine posted by `postStewardshipFine` (`:550-577`).

## What is broken or missing for an AI agent

- **F-02:** `refuge = record.refugeTotalAcres === undefined || (...)` (`:794-797`) waives the gate entirely when acres are absent. The values originate from caller `order_input` options in `src/farmbench/tools/registry/inputs.ts:165-206`, not from planted field state.
- **F-06:** `offTypePct` is recomputed from seed purity (`markets-specialty.ts:298,327-329`) rather than read from the persisted `sample_lot` record, so the physical sample does not gate payment.
- **F-01:** an agent cannot call `record_isolation` with `distanceM` through the advertised schema, so in practice the fail-closed isolation gate blocks every schema-following agent rather than rewarding compliance.
- `seedSkuGateMet` returns true when no programme/SKU is supplied (`specialty-contracts.ts:538-548`), a further permissive default outside the four named gates. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## How to fix

1. Fail closed on missing refuge evidence for programmes that require it, and derive refuge acreage from planted field state rather than caller attestation (F-02).
2. Read persisted sample `offTypePct` at settlement (F-06) and cap purchasable purity at the certified ceiling.
3. Advertise `distanceM` in the `record_isolation` schema (F-01); add a seeded test that failing each gate in turn returns `IDENTITY_GATES_FAILED` with the gate name. [[lat.md/tool-domains#Schema fallbacks]]

## Evidence

`src/farmbench/engine/specialty-contracts.ts:223-247,272-287,358-367,538-577,760-810`; `src/farmbench/tools/registry/markets-specialty.ts:274-307,291-329,330-335,605-622,626-692`; `src/farmbench/tools/registry/inputs.ts:165-206`. [[lat.md/compliance-trade#Specialty contracts and identity preservation]] Probe unavailable (shared-mount EIO).
