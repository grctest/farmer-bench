# Stage 7 — Settlement path

The agent needs the specialty settlement tool to make cash/receivables reflect the gate outcome. **Partly works:** the handler consumes the lot once and posts a real ledger amount equal to the gate-derived payable, but buyer standing and delivery penalties are absent and the reserved slot is notice-only.

## What works

- `settle_specialty_contract` binds contract/identity/lot (`:930-977`), computes gate-derived `ipPayableCents` (`:1088-1105`) and posts it through a balanced ledger to `cash`/`receivables` with `finance.cashCents` refreshed (`:1264-1293,1367-1385`); it records `settledLotIds` so a lot cannot be settled twice. [[lat.md/marketing-channels#Specialty contracts]]
- Caller prices/premiums are ignored and reported (`:1010,1054-1056,1076-1087`); `settledLotPriceCents` (`:1021-1052`) uses lot book value and the market quote. [[lat.md/enterprise-economics#Chains and sale paths]]
- `sign_specialty_contract` books a real dated `delivery` scheduled item (`:452-470`), and the tool is registered once through `specialtyMarketToolEntries` (`:345`). [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **F-05:** the `settledLotPriceCents` call omits `counterpartyScore` and `deliveryMissPenaltyCents`, which the helper supports (`src/farmbench/engine/market-sale-paths.ts:81-84,123-137`). No `settleDueCollections` hook collects the reserved delivery, so a missed window has no price, standing or receivable consequence. [[lat.md/marketing-channels#Forward contracts and collections]]
- **F-04:** `passedSpec`, `ipPremiumCentsPerBu` and `priceCentsPerUnit` remain advertised in the fallback schema despite being ignored.
- **F-03:** the agent cannot discover the right lot from `buildObservation`, because IP lots carry `specialtyIdentity.programmeId`, not top-level `programmeId`.
- **F-08:** malting settlement uses a separate `maltingBarleySettlementCents` path with its own spec rejection (`:1117-1184`), so the agent must know which of two settlement branches applies.

## How to fix

1. Pass engine-derived `counterpartyScore`/`deliveryMissPenaltyCents` into the specialty price, write standing on a miss, and route reserved deliveries through `settleDueCollections`. [[lat.md/community-welfare#Counterparty reputation]]
2. Remove ignored arguments from the fallback schema (F-04) and surface IP lots in observation (F-03).
3. Report the chosen branch (`ip` vs `malting`) and the exact payable breakdown in the settlement result. [[lat.md/validity-evidence#Automated evidence assembly]]

## Evidence

`src/farmbench/tools/registry/markets-specialty.ts:452-470,930-977,1010,1021-1052,1054-1056,1076-1105,1117-1184,1240+`; `src/farmbench/engine/market-sale-paths.ts:81-84,109-194`; `src/farmbench/tools/input-schema-fallbacks.json`. Probe unavailable (shared-mount EIO).
