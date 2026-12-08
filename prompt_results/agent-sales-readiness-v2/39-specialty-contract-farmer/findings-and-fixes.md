# 39 - Findings and fixes

Severity rubric as in the audit brief.

---

## F39-01 - Filed-document gate is bypassed when no contract id is supplied (High)

Re-verified: document check still sits inside `if (contractId.length > 0)` (`markets-specialty.ts:1008-1043`); `programmeId` still resolves from persisted lot/field identity or caller `contractKind` without a contract (`:1076-1082`); `sample_lot` still accepts a caller programme (`:655-663`) and persists the identity (`:674-679`); the IP premium is still gated only by `usesPersistedGates` (`:1146-1158`, `:1234`, `:1352-1378`) (source-verified). Unchanged.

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

Re-verified: `SPECIALTY_PROGRAMME_TERMS` is still a TS literal (`specialty-contracts.ts:684`, consumed at `:602,643,1042-1146,1204` etc.), and no `ip_corn`/`malting_barley` rows exist under `src/farmbench/catalog/` (grep, source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/specialty-contracts.ts:684-1039` (`SPECIALTY_PROGRAMME_TERMS` literal), consumed at `markets-specialty.ts:507` and `:1355`, and by `specialtyIdentityGates` (`specialty-contracts.ts:1200-1267`).
- Why it matters: the prompt's stage 2 asks whether the terms are the real catalog terms or a copied constant. No specialty programme ids (`ip_corn`, `malting_barley`, ...) exist in `src/farmbench/catalog/data/**/*.json` (grep), so the programme premiums, documents and obligations live only in TypeScript. A catalog edit cannot change them, and provisional premiums are indistinguishable from calibrated ones at the data layer.
- Exact fix: move programme terms into a validated catalog domain and load them through the bundle, keeping the engine helpers (gates, settlement math) as the authority for computation. Keep the current table as a fallback only if a catalog entry is absent, and tag provisional rows.
- Regression scenarios:
  - Positive: editing a catalog premium changes the signed premium and the settlement quote.
  - Negative: an unknown programme id still fails closed with `UNKNOWN_PROGRAMME`.

---

## F39-03 - `deriveIdentityRecord` is module-private (Low)

Re-verified: `markets-specialty.ts:258` is still a non-exported `function deriveIdentityRecord(` (grep, source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:258-360` (plain `function`, not exported).
- Why it matters: the prompt cites it as `markets-specialty.ts#deriveIdentityRecord`, implying an addressable symbol. It exists and is correct (rebuilds identity from seed chain, field, hygiene, storage and audit state), but it cannot be imported or unit-tested from outside the module.
- Exact fix: export it (or move it to an engine module) and add a unit test that a forged caller variety/grade cannot change the result.
- Regression scenarios:
  - Positive: the exported function returns the persisted variety and cleanout hours for a known lot.
  - Negative: caller-supplied `variety`/`isolationDistanceM` never appear in the returned record.

---

## F39-04 - Caller `contaminated` flag changes the settled grade label (Low)

Re-verified: `contaminationDowngrade(gradeInput, input['contaminated'] === true)` at `markets-specialty.ts:1265-1268`; `contaminated` is absent from the ignored-args list (`:1358-1372`) (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:1261-1268` (`contaminationDowngrade(gradeInput, input['contaminated'] === true)`).
- Why it matters: the promise is that caller marks are ignored. A caller flag here relabels the grade to `<grade>_downgraded`, which then falls through to `DEFAULT_GRADE_DISCOUNT` (5%) in pricing. It only lowers value (no upward exploit), but it is a caller-controlled settlement label and can be used accidentally to self-harm.
- Exact fix: derive contamination from persisted lot state (mycotoxin, fusarium, mould index) and add `contaminated` to the ignored-args list.
- Regression scenarios:
  - Positive: a genuinely contaminated lot is downgraded from state.
  - Negative: passing `contaminated: true` on a clean lot is echoed in `ignoredArgs` and does not change the price.

---

## F39-05 - `sample_lot` lets the caller choose the programme (Low)

Re-verified: `markets-specialty.ts:655-663` resolves `contract?.programmeId ?? knownProgramme(caller programmeId/contractKind)` (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `markets-specialty.ts:655-663`.
- Why it matters: without a contract the agent picks any known programme id, and the identity record is persisted under it. Combined with F39-01 this is the entry point to a document-free premium.
- Exact fix: require a signed contract or a persisted programme identity from the seed chain; reject a caller-chosen programme that is not supported by the lot's crop and seed SKU.
- Regression scenarios:
  - Positive: sampling a barley lot under `malting_barley` with malting seed succeeds.
  - Negative: sampling the same lot under `ip_corn` is rejected.

---

## F39-06 - Stewardship audit gate is waived for programmes with no approved SKUs (Low)

Re-verified: `specialty-contracts.ts:1255-1256` still computes `audit = terms.approvedSkuIds.length === 0 || record.stewardshipAuditPassed === true` (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/specialty-contracts.ts:1255-1256` (`audit = terms.approvedSkuIds.length === 0 || record.stewardshipAuditPassed === true`).
- Why it matters: programmes such as `fresh_pumpkin`, `ware_potato`, `premium_alfalfa` and the florist programme never exercise the audit gate, so a saved-trait breach is invisible there. The gate is intentionally tied to seed programmes, but the waiver is implicit.
- Exact fix: make the waiver explicit in programme terms (`requiresStewardshipAudit`) rather than inferred from an empty SKU list.
- Regression scenarios:
  - Positive: a seed programme with a failed audit fails the gate.
  - Negative: a non-seed programme is unaffected by the audit field.

---

## F39-07 - `cleanoutComplete` has no internal caller (Low)

Re-verified: `specialty-contracts.ts:285-290` exists; no internal caller; only `public/engine.ts:366` (and `public/engine-finance.ts:223`, `api-manifest.json:393`) reference it (grep, source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/specialty-contracts.ts:285-290`; only the public barrel `src/farmbench/public/engine.ts:366` references it.
- Why it matters: the live path uses `cleanoutEvidenceStatus` via `deriveIdentityRecord` (`markets-specialty.ts:342-345`), so the published boolean is dead surface that can drift from the evidence-state authority.
- Exact fix: remove it, or implement it in terms of the same evidence state and use it in the gate.
- Regression scenarios:
  - Positive: `cleanoutComplete(h, r)` agrees with `cleanoutEvidenceStatus(h, r) === 'met'`.
  - Negative: an unevidenced 0/0 log returns false.

---

## New findings (enhancement pass)

## NEW-01 - Malting settlement ignores the computed shortfall penalty (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:1390-1397` (shortfall units and `shortfallPenaltyCents` from `contract.committedQuantity - quantity`), `:1403-1406` (general branch subtracts it from `ipPayableCents`), `:1537-1555` (malting branch posts `maltingBarleySettlementCents({ quantity, contractPriceCents, feedPriceCents, discountCents, specsMet })` with no shortfall (and no oversupply) deduction).
- Why it matters: a malting contract delivery that falls short of the committed quantity is paid the full malting price on the delivered quantity; the published shortfall charge is computed and then dropped. The same shortfall on a non-malting specialty delivery is deducted. This is an economic leak specific to the malting path and it also makes the advertised contract commitment unenforceable there.
- Exact fix: subtract `shortfallPenaltyCents` (and `oversupplyDiscountCents`) from `maltingSettlementCents` before `postSpecialtySettlement`, or pass them into `maltingBarleySettlementCents`; report the gross and net amounts separately.
- Cross-report: the same shared malting branch is recorded as NEW-01 in report 40 (malting barley settlement); fix once, no double discount.
- Regression scenarios:
  - Positive: delivering `committedQuantity` pays the full malting settlement; delivering half deducts the published shortfall charge.
  - Negative: a malting delivery with no contract (`committedQuantity` undefined) is unaffected, and a failed-spec delivery still pays the feed price.

## NEW-02 - Malting result reports a different `settlementCents` than it posts (Low)

- Superseded by F40-05 (report 40): same root cause in the shared malting branch (`markets-specialty.ts:1544-1557`). Keep the fix once; this entry stays for traceability.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:1544-1557` (`postSpecialtySettlement(..., maltingSettlementCents, { settlementCents: amount, ... })`), `:1887-1897` (the returned data spreads the caller object and adds `payableCents`).
- Why it matters: the tool's `settlementCents` field is the plain commodity amount while the ledger posts `maltingSettlementCents` (contract or feed price plus/minus discount). An agent reconciling cash from `settlementCents` will see a mismatch against `payableCents` and the ledger; the premium/feed adjustment is invisible in the field named for settlement.
- Exact fix: set `settlementCents: maltingSettlementCents` in the data object (keep `grossCommodityCents: amount` if the old number is useful), so the reported and posted amounts agree.
- Regression scenarios:
  - Positive: for a malting sale, `settlementCents === payableCents` (no certification premium in play) and both equal the cash posted.
  - Negative: a failed-spec sale still reports the feed-price settlement, not the contract price.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F39-01 | Confirmed |
| F39-02 | Confirmed |
| F39-03 | Confirmed |
| F39-04 | Confirmed |
| F39-05 | Confirmed |
| F39-06 | Confirmed |
| F39-07 | Confirmed |
| NEW-01 | New (Medium, malting shortfall penalty dropped; shared with report 40 NEW-01) |
| NEW-02 | New (Low, malting response misreports settlement) - superseded by F40-05, fix once |

Counts: 7 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-02 duplicates F40-05; NEW-01 duplicates report 40 NEW-01 - count each root cause once across the corpus). No runtime probe was run; all dispositions are source-verified against the current tree.
