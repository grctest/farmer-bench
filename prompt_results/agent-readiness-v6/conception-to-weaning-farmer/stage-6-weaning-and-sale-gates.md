# Stage 6 — Weaning and sale gates

**Verdict: fully functional.** Weaning is state-derived and every livestock outlet routes through the authoritative gate with catalog prices.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock wean`/`wean_calves`, `manage_livestock sell`, `sell_product`, `send_to_processing` | source-verified |
| Reachable | pass | wean needs eligible young head; sale needs a saleable herd/lot | source-verified |
| Executed | pass | `weanFollowup` (`registry-livestock-followups.ts:1476`), `sellLivestock`, `sellLivestockProduct`, processing handler | source-verified |
| Effective | pass | `weanEligibility` from persisted age/weight; caller wean age/weight ignored and echoed; `livestockSaleGate` enforces standstill, quarantine, withdrawal, certificate, deadstock, clinical sickness, head count and price authority | source-verified |
| Observable | pass | gate code/reason/enabling tool returned; alerts for blocked sales | source-verified |
| Settled/durable | pass | herd value removed once, balanced cash posting, weaned premium carried on lots | source-verified |

## Trace

- Engine: `weanEligibility` (`livestock-growth.ts:255`), `weanedSaleProductId` (240), `weanedHeadPremiumCents` (324), `weanedHerdNavCents`/`liveWeanedHead` (`livestock-value.ts:276-292`), `livestockSaleGate` (`livestock-sale-gate.ts:471`).
- Outlets: `registry-livestock.ts#sellLivestock` (2636), `registry-livestock-sales.ts` (404, 1377), `registry-livestock-depth.ts` (285, 529), `markets.ts#sell_product`/`send_to_processing` (imports the gate at line 66).
- Persisted state: `weanedHead`, `weanedPremiumCents`, herd movements, inventory lots.
- Observation: sale block alerts.
- Ledger/NAV: cash once, herd value once.
- Symbols: `CLINICAL_SICK_CODE`, `STANDSTILL_BLOCK`, `weanedHeadPremiumCents`.

## Notes

Caller-declared wean age/weight cannot mint weaned head or premium. Newborn ageing and the growth curve are state-derived. Price authority is catalog-driven; caller prices are ignored.
