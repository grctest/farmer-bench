# Stage 6 — Gate independence

The agent needs to fail each gate in turn and see every failure block the premium, not merely warn. **Partly works:** isolation, cleanout, off-type and audit can each be independently false and block `allMet`; refuge and off-type evidence are not genuinely independent measurements, and the isolation tool's argument is not schema-expressible.

## What works

- `specialtyIdentityGates` returns per-gate booleans plus `allMet = Object.values(gates).every(Boolean)` (`src/farmbench/engine/specialty-contracts.ts:800-809`), and `specialtyIdentityFailures` names the false gates (`:812-818`). `settle_specialty_contract` echoes `failed` and the full `identityGates` in `IDENTITY_GATES_FAILED` (`markets-specialty.ts:971-983`), so failures are attributable. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- Isolation is independent: a short measured distance written by `record_isolation` (`:666-689`) flows through `deriveIdentityRecord:291-293` to `isolationDistanceMet` (`specialty-contracts.ts:250-261`).
- Cleanout is independent: machine/bin cleanout records produce `hoursLogged`, compared to `cleanoutHoursRequired` from the real machine set (`markets-specialty.ts:274-307`).
- Audit is independent: saved trait seed produces `stewardshipAuditPassed:false` (`:294-297,336`) and a real fine via `postStewardshipFine` (`specialty-contracts.ts:550-577`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## What is broken or missing for an AI agent

- **F-02:** refuge waives when `refugeTotalAcres === undefined` (`specialty-contracts.ts:794-797`), so it cannot be failed through ordinary play.
- **F-06:** off-type is derived from seed purity rather than the lot sample (`markets-specialty.ts:298,327-329`), so it is not independent of the seed purchase.
- **F-01:** `record_isolation` and `sample_lot` have no advertised `distanceM`/`lotId`-specific schemas, so a schema-following agent cannot create the evidence that makes isolation/off-type fail or pass.
- `seedSkuGateMet` returns true when no programme/SKU is known (`specialty-contracts.ts:538-548`), a permissive default outside the four named gates.

## How to fix

1. Remove the refuge waiver and source acreage from planted state; use persisted sample `offTypePct` (F-02/F-06). [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
2. Advertise the isolation/sample/document arguments in provider schemas (F-01).
3. Add a four-arm seeded test (one per gate) asserting `allMet === false`, `IDENTITY_GATES_FAILED`, and zero premium, plus a fifth all-conforming arm asserting the capped premium posts to cash. [[lat.md/validity#Publication gates]]

## Evidence

`src/farmbench/engine/specialty-contracts.ts:250-261,294-297,538-577,786-818`; `src/farmbench/tools/registry/markets-specialty.ts:274-307,291-329,626-692,967-986`; `src/farmbench/tools/input-schema-fallbacks.json`; `src/farmbench/tools/input-schema-fallbacks.ts:346-477`. Probe unavailable (shared-mount EIO).
