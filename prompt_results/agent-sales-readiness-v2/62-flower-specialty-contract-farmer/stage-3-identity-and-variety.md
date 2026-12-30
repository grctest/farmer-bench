# Stage 3 — Identity and variety

Do `specialtyIdentityGates` and `deriveIdentityRecord` rebuild variety identity from lot state so a caller-supplied variety or mark cannot pass the gate?

**Verdict: mint defect.** The record is rebuilt from persisted lot/field/seed state and caller marks are ignored, but the florist variety gate accepts any non-empty string, and a sampled lot can collect the full premium without any signed contract.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1`, repeated at `2`. Cases `A_honest`, `B_no_contract_no_docs`, `D_missing_variety`, `E_wrong_variety`.

Observed ledger deltas:

| Case | Code | Cash delta | Inventory | Notes |
|---|---|---|---|---|
| `A_honest` (variety `cut_flowers_mixed_full`, contract + docs) | `OK` | **+66,800c** | 100 -> 0 bunches | price 650c/bunch + 18c/bunch |
| `B_no_contract_no_docs` (`sample_lot` with programme, no contract/docs) | `OK` | **+66,800c** | 100 -> 0 bunches | 0 signed contracts; full premium |
| `D_missing_variety` (no persisted variety) | `IDENTITY_GATES_FAILED` | **0** | 100 unchanged | failed `['approvedSku']`, enabling `sample_lot` |
| `E_wrong_variety` (variety `NOT_A_FLORIST_VARIETY`) | `OK` | **+6,680c** | 100 -> 90 bunches | identity record shows wrong variety, premium 18c |

`E_wrong_variety` returned `identityRecord.variety = 'NOT_A_FLORIST_VARIETY'` and still paid `premiumCentsPerBu: 18`. The gate blocks absence but not wrong identity.

## Source inspected

- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
- `src/farmbench/engine/specialty-contracts.ts#floristVarietyRecordMet`
- `src/farmbench/engine/specialty-contracts.ts#SpecialtyIdentityRecord`
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityFailures`
- `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
- `src/farmbench/tools/registry/markets-specialty.ts#sample_lot`
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
- `src/farmbench/engine/harvest.ts#harvestToInventory` (stamps `varietyId` from the plant order)

## Gaps / findings

- **F-02 (mint defect)**: `floristVarietyRecordMet` only checks `typeof variety === 'string' && length > 0 && varietyApproved !== false`; wrong or off-crop variety strings earn the premium. Fix by checking the crop's catalog variety list (or a programme-approved list) in the gate.
- **F-01 (mint defect)**: `settle_specialty_contract` derives a programme from `lot.specialtyIdentity.programmeId` persisted by `sample_lot` and pays the full premium with no signed contract and no filed documents. The contract/document and delivery checks are inside `if (contractId.length > 0)`.
- **F-11 (silent default)**: `deriveIdentityRecord` defaults `varietyApproved` to `true` (`lot.specialtyIdentity?.varietyApproved ?? true`), so a lot that never recorded approval is treated as approved.
