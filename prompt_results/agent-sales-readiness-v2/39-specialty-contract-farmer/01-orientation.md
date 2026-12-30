# Orientation — do observation and compliance reads expose terms, documents and gate state?

## What an agent can read before selling

| Surface | File / symbol | What it exposes | Verdict |
|---|---|---|---|
| `get_specialty_terms` (no id) | `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | list of 14 programme ids | works (probe `TERMS_ALL`) |
| `get_specialty_terms` (programme id) | same, via `specialtyProgrammeTerms` | documents, approved SKUs, premium, delivery day, obligations, traps | works (probe `TERMS_IP`) |
| `get_crop_guide` | `src/farmbench/tools/registry/observability.ts:1962` | `specialtyProgrammes` filtered by `terms.programmeId.includes(crop.id)` (premium, name) | partial — id substring match only, no documents or gates |
| `get_observation` sales slice | `src/farmbench/engine/observe-views.ts:2463` (`identityPreserved`) | intended list of IP/malting lots | broken — filter reads top-level `lot.programmeId`, not `lot.specialtyIdentity.programmeId` |
| `get_observation` deadlines | `src/farmbench/engine/observe-views.ts:7672` → `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | `specialty_delivery` deadline + `settle_specialty_contract` | partial — only appears inside `NAMED_DEADLINE_HORIZON_DAYS`; at day 1 (due day 240) it is absent (probe) |
| contract document checklist / gate state | — | no read tool exists | missing |
| `sample_lot` | `src/farmbench/tools/registry/markets-specialty.ts:649` | returns derived identity + `gates` + `failed` | works, but it is a **state-mutating** write, not a read |

## Findings

### O-1 (Medium) — No read-side contract status, document checklist or gate state

After `sign_specialty_contract` returns a contract id, the only way to learn which documents are still missing or which identity gates currently fail is to retry `settle_specialty_contract` (which returns `MISSING_DOCUMENT` / `IDENTITY_GATES_FAILED`) or to call `sample_lot`, which writes lot/field identity. There is no `get_specialty_contract_status` and no observation slice for signed contracts or documents.

- Evidence: `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` has only `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms`, `settle_specialty_contract`; `signedSpecialtyContractsFor` is consumed only by `specialtyContractDeadlines`, `namedDeadlines` and settlement.
- Probe: after `sign_specialty_contract` on day 1, `get_observation` returned no `specialty` deadline (due day 240, outside horizon); no document checklist was present.

**Fix:** add a read-only `get_specialty_contract_status` (contract id → programme, delivery year/day, filed documents, missing documents, entitlement gates, enabling tool per gap) or extend `get_observation` with signed specialty contracts. Keep it pure.

### O-2 (Medium) — `identityPreserved` observation slice misses sampled lots

`src/farmbench/engine/observe-views.ts:2463-2478` filters on `(lot as { programmeId?: string }).programmeId` and falls back to `grade === 'malting'`. `sample_lot` persists identity only under `lot.specialtyIdentity.programmeId` (`withLotIdentity`), and `harvestToInventory` sets a top-level `programmeId` only when the field already carried one at harvest. So a lot sampled after harvest never shows in the observation slice.

- Probe: after `sample_lot` on a harvested corn lot with `specialtyIdentity.programmeId = ip_corn`, `get_observation` sales keys were `saleableLots, gradeDiscountLadder, assetSales, elevator`; `sales.identityPreserved` was absent.
- Fix: read `lot.specialtyIdentity?.programmeId ?? lot.programmeId`, and include the contract id / missing documents when a signed contract matches.

### O-3 (Low) — Contract delivery deadline is horizon-gated

`namedDeadlines` is filtered by `deadline.daysUntil <= NAMED_DEADLINE_HORIZON_DAYS` in `observe-views.ts:7672`, so a day-240 contract signed on day 1 is invisible until close to the window. This is not wrong, but an agent looking for obligations at orientation will not see it. Fix: surface signed specialty contracts separately (O-1) rather than only via the near-term deadline horizon.
