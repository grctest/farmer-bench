# 07 — Sale

## Scope

Milk lots through `sell_product`; `process_livestock` for `beef-calf`/`cull-cow`/
`graded-carcass`; `send_to_processing`, `manage_livestock` `sell`/`auction`/
`processor_delivery`, processor capacity, auction fees/reserves, movement
certificates, and standstills; verify every outlet uses the same sale gates and
posts cash or receivables once.

## Stage verdict

**Fully functional (source-verified).** Every outlet funnels through the
authoritative `livestockSaleGate`; milk settlement reads persisted lot quality;
cash/receivable posting is dated and once-keyed. The only persona gap is that no
fixed-seed 365-day sale/payback run exists (COW-01).

## Evidence matrix

| Gate | Action | Registration → availability | Handler | Gate | Ledger | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `sell_product` (milk) | `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts:1372`), also exposed on apiary/value-added farms | `sellLivestockProduct` (`registry-livestock-sales.ts`) | `milkOutletBlock`, `milkAndBlock`, `milkPayableCeiling` | `milkSettlementValueCents`, receivable/cash once | source-verified |
| Exposed | `process_livestock` | `animalCareToolEntries` (`src/farmbench/tools/registry/animal-care.ts:1173`) | `removeHead` / processing lot transfer | `livestockSaleGate` | carries `weanedPremiumCents`, book value | source-verified |
| Exposed | `send_to_processing` | `marketsToolEntries` (`markets.ts:1880`) | processor pickup; `processorSettlementLagDays` | `livestockSaleGate` + buyer standing | receivable on pickup day | source-verified |
| Exposed | `manage_livestock sell` | `LIVESTOCK_ACTION_HANDLERS` → `sellLivestock` | live-head sale | `liveHeadSaleGateBlock` → gate | sale proceeds offset book value | source-verified |
| Exposed | `auction` | `manageLivestockDepth` (`registry-livestock-depth.ts:270`) | auction settlement, reserve, failed-sale fee | gate | cash/receivable | source-verified |
| Exposed | `processor_delivery` | `manageLivestockDepth` (`registry-livestock-depth.ts:513`) | delivery | gate + welfare/processor acceptance | receivable | source-verified |
| Effective | all-outlet parity | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts`) | shared `LIVESTOCK_SALE_GATE_CODES` | `CLINICAL_SICK`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `CERTIFICATE_REQUIRED`, `DEADSTOCK_NOT_SALEABLE`, `IMMATURE_BATCH` | — | source-verified |

## Trace detail

- **Milk:** `sell_product` reads `settledMilkPricingFromLots` first (collection-time
  fat/protein/SCC/`netMultiplier`), then falls back to herd components; applies
  `milkPayableCeiling(milkOutlet)` (1.25 processor), `tankDumpShare` and
  `milkSpoilageShare`; rejects `COOLER_FAILURE` when dump share is ≥ 1 and
  `ANTIBIOTIC_SCREEN_POSITIVE` on a persisted positive screen.
- **Live head:** `manage_livestock sell` and the sale gate use
  `liveHeadSaleGateBlock` and `saleGateForHerd`, rejecting on withdrawal, quarantine,
  standstill, movement certificate, clinical sickness, dead-stock or immature batch;
  each refusal publishes the enabling tool (`livestockSaleEnablingTool`).
- **Processing:** `process_livestock` transfers removed livestock book value into
  the `weanedPremiumCents` / inventory margin; `send_to_processing` books a
  receivable with `processorSettlementLagDays` (14 / terms multiplier), validates
  the pickup day against processor slot capacity, and is gated by buyer standing
  and the same sale gate.
- **Auction:** `auction` settlement honours the reserve and posts the failure fee
  once (idempotent marker).
- **Movement certificates and standstills:** `manage_livestock action=movement`
  records the certificate; the gate refuses `CERTIFICATE_REQUIRED` without one;
  a standstill blocks trade until it clears through `standstill_status`.
- **Once-only settlement:** all outlets re-check the `livestockSaleGate` before
  debiting/crediting; a duplicate same-day sale returns a refusal rather than
  paying twice (shared `checkLivestockSaleAllowed` and per-head cap semantics).

## Gaps

- No fixed-seed 365-day sale/payback margin (COW-01).
