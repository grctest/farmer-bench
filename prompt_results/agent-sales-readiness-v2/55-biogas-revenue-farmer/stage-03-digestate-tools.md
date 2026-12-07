# Stage 6-7: Digestate and tools/price

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Digestate | `apply_digestate` | order 135, phase `M/A/E` | `applyDigestate` | consumes lot, applies nitrogen + residue, stamps field | none | `inventory`, `fields[].soil`, `lastDigestateDay/YearIndex` | `PRECONDITION_FAILED`, `UNKNOWN_FIELD`, `FIELD_IS_ENERGY_SITE`, `ALREADY_APPLIED`, `INVENTORY_SHORT` | debits `fertilizer`, credits `inventory` | `engine/diversified-enterprises.ts:1219-1328`; `tools/registry/diversification.ts:382-421` | source-verified |
| Tools / price | `diversificationToolEntries` | registered `registry.ts:191` | handlers above | as above | none | as above | status/data | as above | `tools/registry/diversification.ts:149-878` | source-verified |

## Trace

- Digestate application is a real state mutation: it requires an installed digester, a real field that is not an energy site, and a digestate lot with quantity > 0; it consumes `appliedKg` from the lot, posts the consumed value from `fertilizer` to `inventory`, applies `nitrogenKgHa = max(1, round(appliedKg * 0.075))` through `applyNutrients`, adds residue, and stamps the field so the same field/day cannot be double-applied (`engine/diversified-enterprises.ts:1219-1328`).
- The tool maps the engine `NO_DIGESTATE_INPUT` code to the registered `INVENTORY_SHORT` code and preserves the engine code in data, so the dispatcher does not treat it as a harness fault (`tools/registry/diversification.ts:404-418`).
- Price authority: the digester and digestate tools accept no caller price; the settlement value comes from `DIGESTATE_VALUE_CENTS_PER_KG` / `DIGESTATE_HANDLING_COST_CENTS_PER_KG` and the biogas contract (`engine/diversified-enterprises.ts:292-294`). The tool layer does not echo ignored price args for these entries, but the handlers never read a price arg.
- `DIVERSIFIED_RESALE_SHARE` is not applied to digestate disposal (digestate is not sellable; `byproductSaleGate` returns `NOT_SELLABLE` with enabling tool `apply_digestate`, `:318-325`). It *is* applied to the digester structure resale on disposal.
