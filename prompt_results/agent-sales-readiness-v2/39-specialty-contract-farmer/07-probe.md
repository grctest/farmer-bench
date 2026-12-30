# Probe — sell with missing documents and forged marks under `--seed 1`

All probes were run with `bun` against the current tree using `createRun({ seed: '1' })`, `createSession` and `invokeTool` from `src/farmbench/runner/dispatcher.ts`. No live model provider was called.

## P-1 — Missing documents are rejected and name the fixing tool

Staged a signed `ip_corn` contract with only `approved_seed_sku` filed, plus a conforming harvest lot.

`settle_specialty_contract { contractId, lotId, quantity: 100 }` →

```json
{ "code": "MISSING_DOCUMENT",
  "data": { "contractId": "SPEC-TEST-IP",
            "missing": ["isolation_record", "cleanout_log", "off_type_sample"],
            "enablingTool": "file_specialty_document" } }
```

**Pass** — rejection is specific and names the enabling tool.

## P-2 — Forged caller marks are ignored or rejected

- Forged identity keys (`passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `variety`) are not in the closed schema → `VALIDATION_ERROR: must NOT have additional properties`.
- Forged allowed keys (`priceCentsPerUnit: 1`, `grade: 'grade_1'`, `discountCents: 9999`, `contractKind: 'malting_barley'`) →
  - `code: OK`
  - `ignoredArgs: ["priceCentsPerUnit","discountCents","grade","contractKind"]`
  - `priceCentsPerUnit: 460`, `ipPremiumCentsPerBu: 50`, `settlementCents: 51000`
  - `programmeTerms.name: "Malting barley contract"` (misleading echo — C-1)
- A conforming lot settled for 51,000c; a non-conforming lot (wrong SKU, no cleanout) returned `IDENTITY_GATES_FAILED` with `settlementCents: 0` even when forged with `priceCentsPerUnit: 999`.

**Pass on price/identity, with the C-1 echo defect.**

## P-3 — Gate failure names the enabling tool (wrongly)

`IDENTITY_GATES_FAILED` payload:

```json
{ "code": "IDENTITY_GATES_FAILED",
  "data": { "failed": ["approvedSku","cleanout"],
            "enablingTool": "sample_lot",
            "settlementCents": 0 } }
```

The response names `sample_lot`, which in fact re-derives the same gates and cannot repair them. **Fail** (see F-02).

## P-4 — Delivery window gate

- Contract signed day 1, delivery day 240, settled at day 100 → `DELIVERY_WINDOW_NOT_OPEN` naming `end_day`. **Working** for same-year signing.
- Contract signed on day 250 → `deliveryYearIndex: 1`, `deliveryDay: 240`; settled immediately at day 250 (year 0) with all docs and gates met → **`OK`, 51,000c**. **Bug** (see F-01): the settlement gate compares only `clock.day < contract.deliveryDay` and ignores `deliveryYearIndex`.

## P-5 — `record_isolation` caller distance

- `record_isolation { fieldId: 'F-001', distanceM: 999 }` → `OK`, persists `isolationDistanceM: 999`, `isolationMet: true`.
- `record_isolation { fieldId: 'F-NOPE', distanceM: 999 }` → `OK`, `isolationMet: true` (no state change).
- **Fail** — isolation evidence is caller-asserted and unknown ids succeed (F-03 / G-3 / C-4).

## P-6 — `settle_specialty_contract` without contract or identity

A lot with no contract and no persisted identity settled at 46,000c (market 460c × 100 bu, `ipPremiumCentsPerBu: 0`). The tool is therefore usable as a plain commodity outlet, not only as a programme settlement (F-10).

## P-7 — Observation after sampling

`get_observation` sales keys were `saleableLots, gradeDiscountLadder, assetSales, elevator`. `sales.identityPreserved` was absent after `sample_lot` persisted `specialtyIdentity.programmeId = ip_corn` (O-2 / F-05).

## P-8 — Signing & document filing

`sign_specialty_contract { programmeId: 'ip_corn', quantity: 1000 }` → `OK`, contract `SPEC-0-1-ip_corn-1`; `file_specialty_document` valid doc → `filed: true` with remaining list; bogus doc → `VALIDATION_ERROR` listing `accepted` documents and naming `get_specialty_terms`.

## Summary

| Probe | Result |
|---|---|
| P-1 missing docs rejection | pass |
| P-2 forged price/identity | pass with echo defect |
| P-3 gate-failure enabling tool | fail (names `sample_lot`) |
| P-4 delivery window | fail on late-signed contract year |
| P-5 isolation | fail (caller-asserted, unknown id OK) |
| P-6 flat settlement | gap |
| P-7 observation | fail (identityPreserved omitted) |
| P-8 sign/file | pass |
