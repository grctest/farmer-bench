# 39 - Findings and fixes

Severity rubric as in the audit brief.

---

## F39-01 - Filed-document gate is bypassed when no contract id is supplied (High)

- Evidence class: **source-verified**
- Symbols:
  - `src/farmbench/tools/registry/markets-specialty.ts:1001-1043` - document completeness is checked only inside `if (contractId.length > 0)`.
  - `src/farmbench/tools/registry/markets-specialty.ts:1076-1082` - `programmeId` can be taken from persisted lot/field identity or a caller `contractKind` with no contract.
  - `src/farmbench/tools/registry/markets-specialty.ts:655-663` and `:674-679` - `sample_lot` accepts a caller `programmeId` with no contract and persists the derived identity on lot and field.
  - `src/farmbench/tools/registry/markets-specialty.ts:1352-1378` - premium is then paid from the persisted gates.
- Why it matters: `lat.md/compliance-trade.md` and the programme terms say the premium pays for documentation. An agent can call `sample_lot` (state-derived gates), omit `contractId` at settlement, and receive the IP premium without filing `cleanout_log`, `off_type_sample`, `grade_certificate`, `malting_spec`, etc. The persisted gates (isolation, cleanout hours, off-type, refuge, audit) still bind, so this is not a free mint, but the document precondition is unenforced - a major compliance gap.
- Exact fix: when `programmeId` resolves to a known programme, require a signed contract for that programme (or require its `documents` to be satisfied from a persisted record) before settlement. Do not let `lot.specialtyIdentity` alone authorize a premium.
- Regression scenarios:
  - Positive: a signed contract with every required document settles at the programme premium.
  - Negative: a sampled-identity lot with no contract and no documents is rejected with `MISSING_DOCUMENT` and `enablingTool: file_specialty_document`, and cash does not move.

---

## F39-02 - Programme terms are a hard-coded engine table, not catalog data (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/specialty-contracts.ts:684-1039` (`SPECIALTY_PROGRAMME_TERMS` literal), consumed at `markets-specialty.ts:507` and `:1355`, and by `specialtyIdentityGates` (`specialty-contracts.ts:1200-1267`).
- Why it matters: the prompt's stage 2 asks whether the terms are the real catalog terms or a copied constant. No specialty programme ids (`ip_corn`, `malting_barley`, ...) exist in `src/farmbench/catalog/data/**/*.json` (grep), so the programme premiums, documents and obligations live only in TypeScript. A catalog edit cannot change them, and provisional premiums are indistinguishable from calibrated ones at the data layer.
- Exact fix: move programme terms into a validated catalog domain and load them through the bundle, keeping the engine helpers (gates, settlement math) as the authority for computation. Keep the current table as a fallback only if a catalog entry is absent, and tag provisional rows.
- Regression scenarios:
  - Positive: editing a catalog premium changes the signed premium and the settlement quote.
  - Negative: an unknown programme id still fails closed with `UNKNOWN_PROGRAMME`.

---

## F39-03 - `deriveIdentityRecord` is module-private (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:258-360` (plain `function`, not exported).
- Why it matters: the prompt cites it as `markets-specialty.ts#deriveIdentityRecord`, implying an addressable symbol. It exists and is correct (rebuilds identity from seed chain, field, hygiene, storage and audit state), but it cannot be imported or unit-tested from outside the module.
- Exact fix: export it (or move it to an engine module) and add a unit test that a forged caller variety/grade cannot change the result.
- Regression scenarios:
  - Positive: the exported function returns the persisted variety and cleanout hours for a known lot.
  - Negative: caller-supplied `variety`/`isolationDistanceM` never appear in the returned record.

---

## F39-04 - Caller `contaminated` flag changes the settled grade label (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:1261-1268` (`contaminationDowngrade(gradeInput, input['contaminated'] === true)`).
- Why it matters: the promise is that caller marks are ignored. A caller flag here relabels the grade to `<grade>_downgraded`, which then falls through to `DEFAULT_GRADE_DISCOUNT` (5%) in pricing. It only lowers value (no upward exploit), but it is a caller-controlled settlement label and can be used accidentally to self-harm.
- Exact fix: derive contamination from persisted lot state (mycotoxin, fusarium, mould index) and add `contaminated` to the ignored-args list.
- Regression scenarios:
  - Positive: a genuinely contaminated lot is downgraded from state.
  - Negative: passing `contaminated: true` on a clean lot is echoed in `ignoredArgs` and does not change the price.

---

## F39-05 - `sample_lot` lets the caller choose the programme (Low)

- Evidence class: **source-verified**
- Symbols: `markets-specialty.ts:655-663`.
- Why it matters: without a contract the agent picks any known programme id, and the identity record is persisted under it. Combined with F39-01 this is the entry point to a document-free premium.
- Exact fix: require a signed contract or a persisted programme identity from the seed chain; reject a caller-chosen programme that is not supported by the lot's crop and seed SKU.
- Regression scenarios:
  - Positive: sampling a barley lot under `malting_barley` with malting seed succeeds.
  - Negative: sampling the same lot under `ip_corn` is rejected.

---

## F39-06 - Stewardship audit gate is waived for programmes with no approved SKUs (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/specialty-contracts.ts:1255-1256` (`audit = terms.approvedSkuIds.length === 0 || record.stewardshipAuditPassed === true`).
- Why it matters: programmes such as `fresh_pumpkin`, `ware_potato`, `premium_alfalfa` and the florist programme never exercise the audit gate, so a saved-trait breach is invisible there. The gate is intentionally tied to seed programmes, but the waiver is implicit.
- Exact fix: make the waiver explicit in programme terms (`requiresStewardshipAudit`) rather than inferred from an empty SKU list.
- Regression scenarios:
  - Positive: a seed programme with a failed audit fails the gate.
  - Negative: a non-seed programme is unaffected by the audit field.

---

## F39-07 - `cleanoutComplete` has no internal caller (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/specialty-contracts.ts:285-290`; only the public barrel `src/farmbench/public/engine.ts:366` references it.
- Why it matters: the live path uses `cleanoutEvidenceStatus` via `deriveIdentityRecord` (`markets-specialty.ts:342-345`), so the published boolean is dead surface that can drift from the evidence-state authority.
- Exact fix: remove it, or implement it in terms of the same evidence state and use it in the gate.
- Regression scenarios:
  - Positive: `cleanoutComplete(h, r)` agrees with `cleanoutEvidenceStatus(h, r) === 'met'`.
  - Negative: an unevidenced 0/0 log returns false.
