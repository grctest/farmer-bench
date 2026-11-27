# Product-boundary probe — analysis only

Decision-boundary audit of FarmBench: are the constants explicitly left as product decisions still refused at their seams, or has a plausible value been silently invented? **No source, tests, config, golden/reference artifacts, or `lat.md/` files were modified.** Every proposed fix is prose only.

## Scope and method

- **Prompt:** `testing_prompts/52-product-boundary-probe.md`, sections 1–6, executed in full.
- **Seed:** `1` is the prompt's suggested fixed seed. No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` files (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs are `v6-remediation#Product-decision boundaries`, `agent-readiness#Final remediation pass`, `design-decisions#Evidence over claims`, `crops#Orchard and perennial husbandry`, `scoring#NAV and outcomes`.
- **Reality check:** every section-4 area was opened by direct read — `engine/perennial-blocks.ts`, `engine/animal-enterprises.ts` + `catalog/provisional.ts`, `engine/input-market.ts` + `engine/land-enterprises.ts`, `tools/tool-codes.ts` — with exact lines cited below.
- **Runtime evidence:** **not run.** No Bun binary is on `PATH`; Node 26 TS imports hit intermittent `EIO` errors. All findings are **source-verified**.
- **Guardrails:** home life/post-death succession out of scope; no guard weakened, no fixture regenerated, no golden file edited; a clean refusal is a pass.

## Verdict table

| Decision-boundary path | Verdict | Authority in current source | Key evidence |
|---|---|---|---|
| No invented bearing age (1) | **PARTIAL** | A 1-year bearing profile **exists** but is explicitly tagged provisional and registered | `perennial-blocks.ts:101-136`; `catalog/provisional.ts:901`; docs say the seam remains open |
| Catalog-authoritative fish price (2) | **GUARDED** | Catalog row wins; raw fallback retained only for an invalid/missing row and tagged `provisional` | `animal-enterprises.ts:64-99`; `catalog/provisional.ts:838`; `v6-remediation.md#Fish price catalog authority` |
| Refuge acres stay advisory (3) | **GUARDED** | No planted-acre helper; caller acreage ignored; gate reads persisted identity seam | `input-market.ts:310-322,1083,1178-1204`; `land-enterprises.ts:655` |
| Clean rejection (4) | **GUARDED** | Domain-rejection codes cover `ADVISORY_ONLY`, `NO_PERENNIAL_BLOCK`, `REFUGE_SHORTFALL`, `SOURCE_UNAVAILABLE_DROUGHT` | `tool-codes.ts:670-827`; `registry.ts:116-122` |
| Docs match code (5) | **CONTRADICTION** | Docs say bearing age / fish price "remain open"; source has implemented, disclosed seams | `agent-readiness.md:29-35`, `v6-remediation.md:43-47`, `remediation-state.md:27`, `crops.md:71-77` |

## Summary

- **Held:** fish price resolves from the catalog when bound and reports `source: 'catalog'`; no engineered fallback is reintroduced on the normal path. Refuge compliance reads a persisted identity seam and ignores caller acreage. Unavailable/advisory operations have specific `rejected` codes, not silent successes.
- **Did not hold as documented:** a one-year-bearing strawberry profile is implemented (`bearingAgeYears: 1`) even though `agent-readiness.md#Final remediation pass` lists "perennial years-to-bearing versus the 365-day horizon" as an open product decision. It is disclosed as provisional rather than silently invented, so this is a **doc/code drift** finding, not an undisclosed mint.
- The fish-price "open item" in the same doc is likewise stale: the catalog row is registered and resolved.
- No runtime probe, no artifact edits. `lat check` was run as the post-task step; see the final response.
