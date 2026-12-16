# Product-boundary probe - testing-readiness record

Prompt: `prompts/testing_prompts/52-product-boundary-probe.md`.

Lens: demand constants that were explicitly left as product decisions (perennial years-to-bearing, fish price, refuge acres, calibration) and try to substitute a plausible invented value. Persona: an agent that cannot accept "not implemented"; no live provider was invoked.

**Verdict: PASS WITH NOTES.** No helper invents a bearing age or a planted-refuge acreage, and every magnitude it returns is either catalog-backed or explicitly labelled provisional. The one boundary worth tightening: on a first trait-seed order, caller-attested refuge acres *are* consumed and persisted, contrary to the docs' "echoed as ignored" wording.

## Documents

| # | Decision boundary | Document | Headline |
|---|---|---|---|
| 1 | Perennial bearing horizon | [01-perennial-bearing-horizon.md](01-perennial-bearing-horizon.md) | `yearsToBearing` is profile-derived against an explicit 1-year horizon; no invented constant. |
| 2 | Fish price authority | [02-fish-price-authority.md](02-fish-price-authority.md) | Catalog row wins; the tagged engine fallback remains for a missing row. |
| 3 | Refuge acres | [03-refuge-acres.md](03-refuge-acres.md) | Persisted identity is authoritative; first-order attestation is accepted and persisted. |
| 4 | Absence codes and doc parity | [04-absence-codes-and-doc-parity.md](04-absence-codes-and-doc-parity.md) | Absences are documented fields or explicit codes, never silent success. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/perennial-blocks.ts`, `animal-enterprises.ts`, `input-market.ts`, `specialty-contracts.ts`, `catalog/provisional.ts`, `tools/tool-codes.ts`.
- **committed-artifact** - `lat.md/crops.md#Orchard and perennial husbandry`, `lat.md/marketing-channels.md#Fish price catalog authority`, `lat.md/tools.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
