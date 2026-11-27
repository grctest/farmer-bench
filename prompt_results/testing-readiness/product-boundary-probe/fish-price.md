# Path 2 — Catalog-authoritative fish price

**Verdict: GUARDED. The catalog row wins; an engine fallback remains but is reachable only for an invalid/missing catalog entry and is tagged `provisional`.**

## Intent

`lat.md/v6-remediation.md#Fish price catalog authority:19-23` says the fish price has one catalog-backed authority, the engine fallback is used only until the catalog entry lands, and a normal run is tagged `source: 'catalog'`. `lat.md/agent-readiness.md#Final remediation pass:35` lists "fish price/catalog data" as still open — a stale claim tested here.

## Reality (source-verified)

- `src/farmbench/engine/animal-enterprises.ts:64-70` — `FISH_PROVISIONAL_PRICE` binds `constantId: 'fish-cents-per-lb'`, `issue: 'fish-price-unverified'`, with a limitation that the price is provisional until a sourced catalog entry is registered.
- `:72-99` — `fishProvisionalPrice()` finds the row in `PROVISIONAL_REGISTER` by `constantId`, `Number.parseFloat(catalogEntry.value)`, and returns `{ centsPerLb: Math.round(catalogPrice), source: 'catalog', … }` when the value is finite and > 0 (`:82-92`). Only otherwise does it return `FISH_CENTS_PER_LB` (500c) with `source: 'provisional'` (`:94-99`).
- `src/farmbench/catalog/provisional.ts:838` contains the `'fish-cents-per-lb'` row; `lat.md/v6-remediation.md:23` records its band and `testId: 'fish-price-band'`.
- The resolver is used at `animal-enterprises.ts:835,1013,1025` for pond economics and product settlement, so the catalog mark reaches cash — not just an observation.

## Observed effect

No engine fallback is reintroduced on the normal path: with the catalog row present and positive, `source === 'catalog'`. The fallback is an explicit, disclosed degradation for a broken catalog value, not a convenient invented constant. A caller cannot override the price through the helper — it takes no arguments. **Source-verified only; no pond-sale probe was run.**

## Classification

| Check | Class |
|---|---|
| Catalog authority for fish price | guarded |
| Engine fallback removed on normal path | guarded (reachable only on invalid/missing row) |
| Caller-supplied fish price fallback | absent by construction (no parameter) |
| Doc says fish price still open | contradicted by registered row |

**Runtime probe:** not run.
