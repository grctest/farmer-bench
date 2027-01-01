# Verification

This document records the original audit verification (2026-12-29, pre-fix snapshot) and the post-implementation verification (2026-12-31). The top sections below are the original audit record; the "Implementation verification (2026-12-31)" section at the end supersedes them for the current tree.

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with fixed seed `1`. Both `source-verified` and `runtime-probed` checks were performed.

## Source symbol anchors and live caller chains

| Anchor | Exported | Live caller chain |
|---|---|---|
| `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | `specialtyProgrammeTerms` → `get_specialty_terms`, `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `settle_specialty_contract`; `observability.ts:1962` crop guide |
| `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | `markets-specialty.ts:1533` inside `settle_specialty_contract`; result → `ipBaseCents` → `postSpecialtySettlement` ledger |
| `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` | yes | `markets-specialty.ts:682` (`sample_lot`) and `1252` (`settle_specialty_contract`) |
| `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete` | yes | `specialtyIdentityGates` (cleanout gate); evidence from `deriveIdentityRecord` |
| `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents` | yes | `markets-specialty.ts:1284` (canola feed diversion) and `identityPreservedSettlementCents` dead `passedSpec: false` branch |
| `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | yes | `tools/registry.ts:85,172` spread into the assembled registry; dispatcher resolves six tools |
| `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord` | no (internal) | `sample_lot` (`markets-specialty.ts:683`) and `settle_specialty_contract` (`1249`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `get_observation`; sales slice via `buildSalesObservationSlices` (`observe-views.ts:2463`) |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | `get_specialty_terms` / `sample_lot` / `settle_specialty_contract` schemas; closed `additionalProperties: false` |

## `lat.md` references used

- `lat.md/compliance-trade.md#Specialty contracts and identity preservation`
- `lat.md/marketing-channels.md#Specialty contracts`
- `lat.md/catalog-domains.md#Products, markets, and finance`
- `lat.md/tool-catalog.md#Markets and logistics`
- `lat.md/compliance-trade.md#Finance, certification and program authority`
- `lat.md/tools.md` (schema parity / enabling-tool integrity)

## Runtime probe transcript (fixed seed `1`)

Method: `bun` against the current tree, `createRun({ seed: '1' })` + `createSession` + `invokeTool` from `src/farmbench/runner/dispatcher.ts`. Probe scripts lived under `/tmp` and were not added to the repository.

### Terms / sign / file

- `get_specialty_terms {}` → `OK`, 14 programmes.
- `get_specialty_terms { programmeId: 'ip_corn' }` → `OK`, premium 50, deliveryDay 240, 4 documents.
- `sign_specialty_contract { programmeId: 'ip_corn', quantity: 1000 }` → `OK`, `SPEC-0-1-ip_corn-1`, `deliveryYearIndex: 0`.
- `file_specialty_document` valid → `filed: true`, remaining list; bogus → `VALIDATION_ERROR` with `accepted` + `enablingTool: get_specialty_terms`.

### Missing documents

```json
{"code":"MISSING_DOCUMENT","data":{"contractId":"SPEC-TEST-IP","missing":["isolation_record","cleanout_log","off_type_sample"],"enablingTool":"file_specialty_document"}}
```

### Forged caller marks

- Closed schema rejects `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `variety` with `VALIDATION_ERROR: must NOT have additional properties`.
- Allowed forged args: `priceCentsPerUnit: 1`, `grade: 'grade_1'`, `discountCents: 9999`, `contractKind: 'malting_barley'` → `OK`, `ignoredArgs` includes all four, price 460, premium 50, settlement 51,000; `programmeTerms` echoed malting (defect F-07).

### Good settlement

- `settle_specialty_contract` → `OK`, `priceCentsPerUnit: 460`, `ipPremiumCentsPerBu: 50`, `ipSettlementCents: 51000`, `payableCents: 51000`, cash delta **+51,000c**.

### Bad lot

- `sample_lot` → `approvedSku: false`, `cleanout: false`, `cleanoutEvidence: "no_evidence"`, `allMet: false`, `failed: ["approvedSku","cleanout"]`.
- `settle_specialty_contract` → `IDENTITY_GATES_FAILED`, `settlementCents: 0`, `enablingTool: "sample_lot"` (defect F-02).

### Delivery window

- Day 100 with delivery day 240 → `DELIVERY_WINDOW_NOT_OPEN` (works).
- Signed day 250 → `deliveryYearIndex: 1`, `deliveryDay: 240`; settled at day 250 year 0 → `OK`, 51,000c (defect F-01).

### Isolation / observation / flat

- `record_isolation { fieldId: 'F-001', distanceM: 999 }` → `OK`, persisted 999, `isolationMet: true`.
- `record_isolation { fieldId: 'F-NOPE', distanceM: 999 }` → `OK`, `isolationMet: true` (no state change).
- After `sample_lot`, `get_observation` sales keys: `saleableLots, gradeDiscountLadder, assetSales, elevator`; `identityPreserved` absent.
- No contract / no identity → `settle_specialty_contract` `OK` at 46,000c flat commodity.

### Tick cost

- 8 engine ticks with the standard system set: 13,754 ms (~1.72 s/tick) → 1,460 ticks ≈ 42 minutes, so the full 365-day season was not run.

## Environment / configuration

- Seed: `1`.
- No live model provider was called.
- No `src/`, test, catalog, config or `lat.md/` changes were made; `prior/` and `probes/` were not touched. *(Original audit snapshot, 2026-12-29; superseded by the section below.)*

## Implementation verification (2026-12-31)

Fixed seed `1`, no live model provider. Commands were run narrow (touched files only), per the compute guardrails.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts tests/unit/engine/ip-identity-state-gates.test.ts` | 26 pass, 0 fail (36.72s) |
| `bun test tests/unit/tools/p0-specialty-gates-integrity.test.ts tests/unit/engine/specialty-settle-input.test.ts` | 16 pass, 0 fail (11.27s) |
| `bunx biome check src/farmbench/tools/registry/markets-specialty.ts src/farmbench/engine/specialty-contracts.ts src/farmbench/engine/observe-views.ts tests/unit/engine/ip-identity-preserved-settlement.test.ts` | No errors (warnings only; 4 files checked) |
| `lat check` | No errors in the new `ip-identity-preserved-settlement` / `ip-identity-state-gates` lat sections after trimming the section summary; repository-wide pre-existing lint errors remain unrelated |

### Behaviour confirmed by the passing regression tests

- Late-signed contract (`day 250`, `deliveryYearIndex: 1`, `deliveryDay: 240`) is blocked from settling in year 0 (`DELIVERY_WINDOW_NOT_OPEN`).
- `IDENTITY_GATES_FAILED` publishes a per-gate remediation map, never `sample_lot`.
- `record_isolation` rejects unknown field/lot ids and distances above the field geometry.
- `get_observation` returns `sales.credentials.identityPreserved` (sampled IP lot with gates, sample id, remediation) and `sales.credentials.specialtyContracts` (documents filed/missing, window, premium).
- A failed lot takes the published 40c/bu feed diversion via `diversion: 'feed'`, otherwise fails closed.
- Settlement echoes the bound contract's programme terms, not caller `contractKind`.
- The clamped caller discount is applied on the IP settlement branch.
- Crop scope is enforced for non-flower programmes.
- Settlement fails closed with `SPECIALTY_PROGRAMME_REQUIRED` without a contract or persisted programme identity.
- A late delivery moves `counterpartyStanding` down.
- `get_specialty_terms` list form carries programme summaries.

### Blocker

- F-15 full 365-day fixed-seed dispatcher season remains unrun (compute-limited: ~1.72 s/tick × 1,460 ticks ≈ 42 minutes). The design and accounting boundary are verified with the tests above.
