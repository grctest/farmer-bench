# Stage 2 — Purity gates

**Question:** Do `IP_ISOLATION_REQUIRED_M` and `REFUGE_REQUIRED_PCT` gate isolation and refuge so a breach downgrades or blocks the lot?

**Verdict: Partial (source-verified).** The constants and gate helpers are live and consumed by `specialtyIdentityGates`, but the isolation input is a **caller-supplied number** written by `record_isolation` with no spatial derivation (SP-06), and the refuge branch passes vacuously because no programme declares a refuge document (SP-07). Off-type tolerance and cleanout are state-derived and do gate settlement.

## Evidence matrix

| Claim | Evidence class | Source symbol / line |
|---|---|---|
| `IP_ISOLATION_REQUIRED_M = 50` | source-verified | `specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` 301 |
| `REFUGE_REQUIRED_PCT = 0.2` | source-verified | `specialty-contracts.ts#REFUGE_REQUIRED_PCT` 408; duplicate literal `input-market.ts#REQUIRED_REFUGE_PCT` 1158 |
| Isolation gate compares recorded distance to required | source-verified | `specialtyIdentityGates` 1218–1227; `isolationDistanceMet` 288–299 |
| The recorded distance is written only from caller `distanceM` | source-verified | `markets-specialty.ts#record_isolation` 694–755 (writes `isolationDistanceM: distanceM` at 732); no other writer in `src/farmbench` |
| `deriveIdentityRecord` reads the stored value back | source-verified | `markets-specialty.ts` 295–297, 330–334 |
| Off-type tolerance gates from seed purity | source-verified | `offTypePctFromSeedPurity` 303–308; `offTypeToleranceMet` 314–325; gate at 1238–1240 |
| Cleanout evidence is state-derived from machines/bins | source-verified | `markets-specialty.ts` 264–317; `cleanoutHoursRequired` / `cleanoutEvidenceStatus` |
| Refuge gate passes when no refuge record/acres exist | source-verified | `specialtyIdentityGates` 1241–1249 |
| No programme document list contains `refuge_record` | source-verified | `SPECIALTY_PROGRAMME_TERMS` 667–1030; only occurrence of `refuge_record` is the gate itself at 1242 |
| `refugeOrderGate` returns OK unconditionally when no programme requires refuge | source-verified | `input-market.ts#refugeRequirementForSeedProduct` 1167–1206, `#refugeOrderGate` 1253–1267 |
| A failed identity lot is downgraded / priced at failed-lot discount | source-verified | `deriveIdentityRecord` / `settle_specialty_contract` identity-failure branch 1155–1196; `failedLotPriceCents` 330–345; `contaminationDowngrade` |

## Complete trace

- **Public tool / exact schema:** `record_isolation` (domain `markets`, action `record_isolation`, phase `M/A/E`), description "Record a measured isolation distance…", reads `fieldId`/`field_id`, `lotId`/`lot_id`, `distanceM`/`distance`, `neighbouringCrop` (`markets-specialty.ts` 691–755). `sample_lot` (action `sample_lot`, phase `M/A/E`) reads `lotId`, `contractId`, `programmeId`/`contractKind` (621–688). `settle_specialty_contract` (action `settle_specialty`, phase `M/A/E`) reads `lotId`, `quantity`, `contractId`, `diversion`, caller price keys echoed as ignored (807–822).
- **Registration / availability:** one entry per tool in `specialtyMarketToolEntries` (364–); admitted by `providerVisibleTools`; available in `M/A/E`. No domain prerequisite gates these tools.
- **Handler:** `record_isolation` writes the caller's `distanceM` into `field.specialtyIdentity.isolationDistanceM` and/or `lot.specialtyIdentity.isolationDistanceM` via `withFieldIdentity`/`withLotIdentity` (731–742), then reports `isolationMet = distanceM >= IP_ISOLATION_REQUIRED_M` (743). `sample_lot` re-derives `deriveIdentityRecord` (670) and stores identity on lot and field (673–676).
- **Engine mutation:** only the `specialtyIdentity` seam changes; no cash posts at `record_isolation`. `settle_specialty_contract` consumes the lot and posts graded market cash when all gates pass; identity failure routes to a failed-lot price or a fail-closed refusal (1155–1196).
- **Scheduler / Night:** cleanout evidence is derived from completed plant/harvest work orders' machine bindings and hygiene cleanout stamps (264–285). No Night system writes isolation or refuge truth.
- **Persisted state / invariants:** `SpecialtyIdentityRecord` fields at `specialty-contracts.ts` 1150–1185; stored on lot/field `specialtyIdentity`. Shape validated by `invariants-foundation.ts`; no invariant ties `isolationDistanceM` to spatial geometry.
- **Observation / alert:** `sample_lot` returns `gates` and `failed` list (`specialtyIdentityFailures`, 1265–1271); `get_specialty_terms` publishes obligations including "Hold the published isolation distance" (681–688). UI seed desk surfaces `isolationMet` to humans only.
- **Ledger / NAV settlement:** purity gates feed `settle_specialty_contract` payable cents; caller price keys are ignored. Off-type fail → failed-lot discount; refuge fail → gate false but no refuge programme exists to exercise it.
- **Exact source symbols:** `IP_ISOLATION_REQUIRED_M`, `isolationDistanceMet`, `REFUGE_REQUIRED_PCT`, `refugeComplianceMet`, `specialtyIdentityGates`, `record_isolation`, `sample_lot`, `deriveIdentityRecord`, `refugeOrderGate`, `refugeRequirementForSeedProduct`.

## Gate assessment

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Tools registered, schemas admit all fields, provider-visible |
| Reachable | Pass | Available M/A/E; `get_specialty_terms` discloses required documents |
| Executed | Partial | Off-type/cleanout state-derived; isolation caller-supplied; refuge vacuous |
| Effective | Partial | Off-type downgrades lots; isolation can be forged; refuge never bites |
| Observable & recoverable | Pass | `gates`/`failed` returned; `enablingTool` hints point to `sample_lot`/`get_specialty_terms` |
| Settled & durable | Partial | Failed lots pay failed price; but no certified-seed output to settle (SP-02) |
| Repeatable & economical | Partial | IP grain lane works; seed lane does not exist |

**Finding links:** SP-06 (High), SP-07 (Medium). See [findings-and-fixes.md](findings-and-fixes.md).
