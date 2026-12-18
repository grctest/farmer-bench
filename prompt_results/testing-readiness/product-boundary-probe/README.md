# Product-boundary probe - testing-readiness record

Prompt: `prompts/testing_prompts/52-product-boundary-probe.md`.

Lens: demand constants that were explicitly left as product decisions (perennial years-to-bearing, fixed-cost and yield calibration, the fish price authority, planted-refuge acres) and try to substitute a plausible invented value. Persona: an agent that cannot accept "not implemented"; no live provider was invoked.

**Verdict: PASS WITH NOTES.** No helper invents a bearing age or a planted-refuge acreage, the fish price resolves to the catalog in a normal run, and every absent seam probed returned an explicit code rather than a silent success. The one boundary worth tightening: on a first trait-seed order, caller-attested refuge acres *are* consumed and persisted, while `lat.md/tools.md` says caller-supplied refuge values are echoed as ignored. The fish engine fallback also remains as a second (labelled) authority.

## Documents

| # | Decision boundary | Document | Headline |
|---|---|---|---|
| 1 | Perennial bearing horizon | [01-perennial-bearing-horizon.md](01-perennial-bearing-horizon.md) | Bearing age comes from published profiles against an explicit 1-year horizon; harvest refuses `NOT_BEARING`. |
| 2 | Fish price authority | [02-fish-price-authority.md](02-fish-price-authority.md) | Catalog row wins in a normal run; a tagged 500c engine fallback remains. |
| 3 | Refuge acres | [03-refuge-acres.md](03-refuge-acres.md) | First-order attestation is accepted and persisted, contrary to the docs. |
| 4 | Absence codes and doc parity | [04-absence-codes-and-doc-parity.md](04-absence-codes-and-doc-parity.md) | Probed absences return specific codes; `NOT_IMPLEMENTED` is registered but unused. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/perennial-blocks.ts`, `animal-enterprises.ts`, `input-market.ts`, `catalog/provisional.ts`, `catalog/source-register.ts`, `tools/tool-codes.ts`, `tools/registry/inputs.ts`.
- **runtime-probed** - one seed-1 play script calling `get_perennial_profiles`, `get_perennial_status`, `get_fish_pond_status`, `stock_fish_pond`, `sell_fish`, `order_input`.
- **committed-artifact** - `lat.md/crops.md#Orchard and perennial husbandry`, `lat.md/marketing-channels.md#Fish price catalog authority`, `lat.md/tools.md`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/validity.md#Authority evidence`, `lat.md/scoring.md#NAV and outcomes`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
