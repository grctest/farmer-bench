# Decision boundary 4 — clean rejection and docs/code parity

## Prompt requirement

Each unavailable seam must return a specific code or a documented absence, never a silent success. A documented product decision must not be described as an implemented mechanic in the design docs.

## Result-code inventory (source-verified)

`src/farmbench/tools/tool-codes.ts` registers every code observed in the probes:

| Code | Where registered | Meaning |
|---|---|---|
| `UNKNOWN_PRODUCT` | `tool-codes.ts:455` | unknown perennial crop id / training system |
| `NOT_BEARING` | `tool-codes.ts:279` | harvest before the profile bearing age |
| `NO_PERENNIAL_BLOCK` | `tool-codes.ts:282` | harvest/remove/care on a field with no block |
| `REFUGE_REQUIRED` | `tool-codes.ts:385` | no refuge acreage persisted for a refuge-requiring programme |
| `REFUGE_SHORTFALL` | `tool-codes.ts:386` | refuge share below the published 20% |
| `VALIDATION_ERROR` | `TOOL_RESULT_CODES` | closed-schema unknown arg / malformed input |
| `NOT_FOUND` | canonical; `UNKNOWN_TOOL` / `UNKNOWN_ID` aliases (`tool-codes.ts:65-71`) | unknown tool or unknown product |

## Runtime rejections (seed 1)

| Call | Result code | `ok` | State identity | NAV effect |
|---|---|---|---|---|
| `establish_perennial_block` unknown crop `olive` | `UNKNOWN_PRODUCT` | false | unchanged | 0 |
| `establish_perennial_block` extra bearing/fixed-cost/yield args | `VALIDATION_ERROR` | false | unchanged | 0 |
| `establish_perennial_block` apple (opening cash) | `INSUFFICIENT_CASH` (`rawCode: INSUFFICIENT_FUNDS`) | false | unchanged | 0 |
| `get_perennial_status` extra `yearsToBearing` arg | `VALIDATION_ERROR` | false | unchanged | 0 |
| `harvest_perennial_block` apple block before bearing | `NOT_BEARING` | false | unchanged | 0 |
| `harvest_perennial_block` no block | `NO_PERENNIAL_BLOCK` | false | unchanged | 0 |
| `sell_fish` with price override | `VALIDATION_ERROR` (`ignoredArgs: ['priceCents']`) | false | unchanged | 0 |
| `order_input` refuge contract, no acres | `REFUGE_REQUIRED` | false | unchanged | 0 |
| `order_input` refuge contract, 5/100 | `REFUGE_SHORTFALL` | false | unchanged | 0 |
| `order_input` unknown product | `NOT_FOUND` (`rawCode: UNKNOWN_ID`) | false | unchanged | 0 |
| unknown tool name | `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`) | false | unchanged | 0 |
| `get_fixed_cost_calibration` | `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`) | false | unchanged | 0 |

No unavailable seam returned `OK` or a silent success. Unknown tools are canonicalized to `NOT_FOUND` while preserving `rawCode: UNKNOWN_TOOL` in data, which is the published alias policy (`LEGACY_TOOL_CODE_ALIASES`).

## The absent seams the prompt asks for

| Requested seam | Tool surface | Result | Classification |
|---|---|---|---|
| Bearing-age constant | `get_perennial_profiles` / `get_perennial_status` | Published profile values (apple 4, grape 3, peach 3, cherry 5, strawberry 1); no arbitrary fallback | implemented published constant, tagged provisional for strawberry |
| Fixed-cost calibration | none | `NOT_FOUND` (`UNKNOWN_TOOL`) | **documented absence? no** — see F2 |
| Yield calibration | `PERENNIAL_PROFILES` yields only | No calibration seam or tool; no invented value on request | documented absence is implicit (per-profile bands) |
| Fish price fallback | `fishProvisionalPrice` | Catalog value wins; engine literal fallback remains at `animal-enterprises.ts:91` | disclosed fallback (F1) |
| `refugeAcres` helper / opportunity credit | none | No helper or credit exists; refuge is a gate only | correct absence |

## Docs-to-code parity (doc-verified + source-verified)

| Doc claim | Code evidence | Verdict |
|---|---|---|
| `lat.md/crops.md#Orchard and perennial husbandry`: PERENNIAL_PROFILES publishes apple/grape/peach/cherry/strawberry with bearing ages, care windows, costs and yield/price bands | `perennial-blocks.ts:112-204` | matches |
| `lat.md/crops.md`: `get_perennial_status` reports years-to-bearing and flags payback beyond the 365-day horizon; `get_perennial_profiles` exposes the profiles | `tools/registry/perennial-blocks.ts:582-735` | matches |
| `lat.md/crops.md`: strawberry band is a tagged estimate (registered provisional, 50% haircut) | `perennial-blocks.ts:205`, `catalog/provisional.ts:955` | matches |
| `lat.md/marketing-channels.md#Fish price catalog authority`: one catalog authority; fallback only when no valid row resolves; literal `?? 500` | `animal-enterprises.ts:75-125`, `catalog/provisional.ts:892` | matches (fallback disclosed; F1) |
| `lat.md/marketing-channels.md#In-transit exposure and refuge terms`: 20% share, `order_input` enabling tool, obligation not a sale adjustment | `input-market.ts:1157-1158`, `market-input-read.ts:32-44` | matches |
| `lat.md/validity.md#Authority evidence`: authority map is advisory evidence, not a publication gate | `validity/authority-map.ts`, `validity/capabilities.ts` (`authorityLivenessGate`) | matches |
| `lat.md/design-decisions.md#Evidence over claims`: a plausible number is not an implementation | No fabricated constant found at the boundaries | matches |

No design doc describes a product decision (fixed-cost calibration, yield calibration) as an implemented mechanic. The reverse gap — an absent seam with no explicit note — is F2.

## Authority-map coverage note

`src/farmbench/validity/authority-map.ts` lists 15 helpers (from `executeCommand` to `waterStressFactor`) and none of the decision-boundary seams in this probe. That is consistent with its stated purpose (a liveness map for published advisory helpers), not a defect: the probe's seams are either public tools or undisclosed constants in the engine, and the map only covers helpers that could be mistaken for settlement authority.

## Guardrails confirmed

- No `src/`, test, catalog, config or `lat.md/` file was modified by this audit.
- No fixture or golden file was regenerated to hide a divergence.
- Every expected rejection above is recorded as an expected outcome, not treated as an error.
