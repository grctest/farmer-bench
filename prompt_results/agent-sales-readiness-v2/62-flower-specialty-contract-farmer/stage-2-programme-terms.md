# Stage 2 — Programme terms

Are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant, and is a florist programme present in them?

**Verdict: works for the live terms table; catalog provenance is missing.** `SPECIALTY_PROGRAMME_TERMS` is the single authority the sign/read/settle tools use and `florist_recurring` is present, but it is a TypeScript constant rather than catalog data and the doc set is duplicated in a second stale table.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1`, repeated at `2`. Case `N_orientation` plus source inspection.

Observed ledger delta: **0** (read/sign-terms inspection).

Observed results:

- `get_specialty_terms({ programmeId: 'florist_recurring' })` returned the florist row: `unit: bunch`, `deliverySlots: ['morning','afternoon']`, `premiumCentsPerBu: 18`, `shortfallPenaltyCentsPerUnit: 15`, `recurring: true`, `allowedCropIds: ['cut_flowers','sunflower_flowers']`.
- `SPECIALTY_PROGRAMME_TERMS` is a literal array in `src/farmbench/engine/specialty-contracts.ts`; `rg 'florist_recurring' src/farmbench/catalog/data` returned zero matches.
- Live callers of `specialtyProgrammeTerms` / `SPECIALTY_PROGRAMME_TERMS`: `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_specialty_terms`, `observe-views`, `observability`, `input-market` and `market-system`.

## Source inspected

- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (florist row at `programmeId: FLORIST_PROGRAMME_ID`)
- `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeTerms`
- `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammePremiumCentsPerBu`
- `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeUnit`
- `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeDeliverySlots`
- `src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms`
- `src/farmbench/tools/registry/observe.ts#SPECIALTY_CONTRACT_DOC_ROWS`

## Gap / finding

- **F-08**: programme terms are not catalog-backed even though the docs describe catalog-owned programme terms; `SPECIALTY_CONTRACT_DOC_ROWS` is a second hand-maintained copy that has already drifted (no florist rows).
- **F-10**: `contractFallbackPriceCents` has no specialty sale-path caller (only a quote readout); `contractSettlementCents` is computed in the florist settlement but the final payable uses `identityPreservedSettlementCents` instead.
