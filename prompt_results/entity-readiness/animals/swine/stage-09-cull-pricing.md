# Stage 9 - When to sell or cull, and price by grade

**Status: Fully functional at source level (source-verified).** Cull class is derived from persisted age, condition, health, disease and open days; every outlet runs the same gate; caller price/class can only downgrade.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Cull class derived (aged sow past 900 d, open past the 96-day floor, low condition/health) | `sell`, `cull_livestock`, `manage_processor_queue` | `livestock-cohorts.ts#cullClassForHerd` swine branch (`aged_sow` vs `prime`) | herd fields | cull advice | price curve | source-verified |
| Cull priced distinctly from market pork | sale | `registry-livestock.ts#CULL_CLASS_DISCOUNT` (`aged_sow 0.4`), `livestock-breeding.ts#cullValueCents` condition factor, `#DEFAULT_CULL_PRICE_CENTS_PER_KG.swine=165` | n/a | quote | proceeds | source-verified |
| Caller cannot upgrade grade/class/price | `sell` | `sellLivestock` (caller class only if more discounted; price args echoed in `ignoredPriceArgs`) | n/a | ignored args | engine price | source-verified |
| Every outlet gates the same | spot/processor/contract/auction | `livestockSaleGate` in `registry-livestock.ts#liveHeadSaleGateBlock`, `registry-livestock-depth.ts`, `registry-livestock-sales.ts` | gate result | refusal codes | none | source-verified |
| Withdrawal/quarantine/standstill unsellable | all live outlets | gate order: clinical -> standstill -> quarantine -> material vector -> radius -> withdrawal -> deadstock -> certificate | n/a | codes | none | source-verified |

## Trace

The cull decision starts from `cullClassForHerd`, which for swine uses the 900-day
lifespan, the 0.4 replacement policy (96-day open floor) and condition/health.
The `sell` action recomputes the quote and only accepts a worse caller class. The
auction path derives bids from weight, condition, welfare and standing; the
processor path derives the carcass grade. All of them call the unified gate first.

## Findings

No new live-path finding. The one structural note is that `aged_sow` is a class on
the same aggregate herd, not a separate sow record, so a cull sale removes head
from the mixed herd proportionally.
