# Step 3 — Proposed helper extractions

All extractions are structural moves, not deletions; no value, order or draw changes. [source-verified]

- `applyHarvestCompletion` → `deriveHarvestOutcome`, `applyHarvestFieldChanges`, `postHarvestLedger` (keep the draw and three postings in order).
- `hire_contractor` invoke → named helpers for service/capacity/effect; keep the no-service refusal first (`:2027-2033`).
- `activateOperationWorkOrder` → `preflightActivation` + `commitActivation`; keep all ten early returns and their codes/payloads.
- `sellLivestockProduct` → ordered action-table helpers mirroring existing outside switches at `:76-105`, `:980-997`, `:997-1026`.
- `createPlantingWorkOrder` → reuse the existing action-table seam.
- `collectLivestock` → group split with a shared accumulator.
- System factories (`agronomy`, `livestock-tick`, `bees`) → keep factory/inner-run seam and extract *pure* phase helpers; do not hoist draws.

`lat.md/code-quality-improvements.md:50` confirms none of these splits has been applied. [committed-artifact]
