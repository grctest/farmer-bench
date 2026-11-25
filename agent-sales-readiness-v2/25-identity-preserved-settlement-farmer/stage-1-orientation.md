# Stage 1 — Orientation

The agent needs specialty contract terms, identity gates and sample status before sale. **Partly works:** a `credentials.identityPreserved` slice exists, but its filter misses lots whose programme is stored under `specialtyIdentity`, and there is no contract/status read tool, so the agent cannot orient on its own IP lots.

## What works

- `SalesObservation.credentials.identityPreserved` (`src/farmbench/engine/observe.ts:700-705`) carries `lotId`, `programmeId`, `premiumCentsPerBu` and `enablingTool:'settle_specialty_contract'`. [[lat.md/tools#Observations]]
- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:693-735`) lists programme ids and returns the full contract-doc text (documents, premium, obligations, traps) from `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:584-693`). Its fallback schema includes `programmeId`/`programme`. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- `sample_lot` computes and returns a full gate report (`markets-specialty.ts:605-622`), so an agent that knows to call it can see gate status.

## What is broken or missing for an AI agent

- **F-03:** `src/farmbench/engine/observe-views.ts:613-618` filters lots by top-level `lot.programmeId` or `grade === 'malting'`, while `withLotIdentity` writes `lot.specialtyIdentity` (`markets-specialty.ts:148-163`). A typical IP lot therefore never appears in `credentials.identityPreserved`.
- No tool lists signed contracts; `signedContractsFor` is referenced only inside `markets-specialty.ts` (`:75,87,1149`), so the `contractId` from the sign response must be remembered or the sale cannot be bound.
- Gate status, remaining documents and sample status are not in `buildObservation`; the agent must call `sample_lot`/`get_specialty_terms` explicitly, and those tools' schemas are incomplete (F-01).

## How to fix

1. Widen the observation filter to `lot.specialtyIdentity?.programmeId` and source `premiumCentsPerBu` from it.
2. Add a `get_specialty_status` read tool (or extend `get_specialty_terms`) listing signed contracts, filed documents and per-lot gate status with enabling tools. [[lat.md/tool-catalog#Observation and memory]]
3. Advertise `programmeId` in the sign tool schema so the agent can reach the loop at all (F-01). [[lat.md/tool-domains#Schema fallbacks]]

## Evidence

`src/farmbench/engine/observe.ts:700-705`; `src/farmbench/engine/observe-views.ts:613-629`; `src/farmbench/tools/registry/markets-specialty.ts:75-87,148-163,605-622,693-735`; `src/farmbench/engine/specialty-contracts.ts:584-693`. Probe unavailable (shared-mount EIO), see folder README.
