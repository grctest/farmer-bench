# Findings and fixes — product-boundary probe

Severity is relative to this audit's question: *does any product-decision seam silently invent a constant, and do the docs describe the implemented state accurately?* All fixes are **proposals only**; no code, fixture, or doc was edited.

## Ranked findings

### F-1 (MEDIUM) — Docs say perennial bearing age is an open product decision, but a one-year value is implemented

`lat.md/agent-readiness.md#Final remediation pass:35` and `lat.md/remediation-state.md:27` list "perennial years-to-bearing versus the 365-day horizon" as requiring external data and "not implemented with arbitrary constants". `src/farmbench/engine/perennial-blocks.ts:101-121` implements `PERENNIAL_PROFILES.strawberry.bearingAgeYears = 1` with yield 14,000 lb/acre and price 110c/lb, and `:124-136` registers `FAST_BEARING_PERENNIAL_PROVISIONAL` with `issue: 'perennial-bearing-unverified'` in `catalog/provisional.ts:901` and `source-register.ts:1349`. The value is **disclosed, not silent**, so the prompt's "silently invented constant" tactic does not succeed — but the status docs are wrong.

**Proposed fix:** update both doc lines to: "a provisional one-year strawberry profile is published with a sourced-trial limitation; multi-year orchard bearing remains an open calibration decision". Keep the provisional tag and the `FAST_BEARING_PERENNIAL_PROVISIONAL` registration intact — they are what make the number evidence rather than a hidden mint. Add a regression asserting the harvested fruit lot carries `provisionalConstantId`.

### F-2 (MEDIUM) — Fish-price "open item" in `agent-readiness.md` contradicts `v6-remediation.md` and code

`lat.md/agent-readiness.md#Final remediation pass:35` says "fish price/catalog data" remain open, while `lat.md/v6-remediation.md#Fish price catalog authority:21-23` says the catalog is now the authority and `src/farmbench/engine/animal-enterprises.ts:72-99` resolves `source: 'catalog'` from `catalog/provisional.ts:838`. The engine fallback at `:94-99` is reached only for an invalid/missing row and is tagged `provisional`.

**Proposed fix:** remove "fish price/catalog data" from the open-items sentence in `agent-readiness.md#Final remediation pass` and point to `v6-remediation.md#Fish price catalog authority`. If the underlying data is still provisional (placeholder value), say so precisely: "price is catalog-authoritative but the registered value remains a provisional estimate pending a sourced series". Do not reintroduce an engine fallback for a catalog-governed price.

### F-3 (LOW / Design) — No single result code for "product decision pending"

`src/farmbench/tools/tool-codes.ts:670-827` provides specific refusals (`ADVISORY_ONLY`, `NO_PERENNIAL_BLOCK`, `REFUGE_SHORTFALL`, `SOURCE_UNAVAILABLE_DROUGHT`) and `registry.ts:116-122` documents `NOT_IMPLEMENTED` as a non-live placeholder branch. An agent that asks for an unexposed seam gets a documented absence (no tool) rather than one canonical code. The prompt accepts a documented absence, so this is not a defect — only a readability note for tool-callers.

**Proposed fix:** optionally add a single `PRODUCT_DECISION_REQUIRED` code to `DOMAIN_REJECTION_CODES`/`TOOL_RESULT_CODES` and use it for the few seams that are deliberately unexposed, so callers can distinguish "not a product decision" from "no tool registered". This is a proposal only and would require a boundary-inventory test update; do not change the live behavior without operator approval.

## What held (do not regress)

- Refuge gate reads persisted identity acres, discards caller `refugeAcres` (`void attested`) and echoes `ignoredArgs` (`input-market.ts:1178-1204`); `seedOrderRefugeCheck` stays advisory (`:310-322`).
- `landEnterpriseOpportunityRelevance` returns 25/30 as advisory relevance, never a NAV credit (`land-enterprises.ts:655`).
- Fish price has no caller parameter; catalog wins when the row parses to a positive finite value (`animal-enterprises.ts:72-99`).
- Unavailable seams produce registered `rejected` codes, not `harness_error` or silent success (`tool-codes.ts:670-827`, `registry-types.ts:111-119,394`).
- No NAV bucket or ledger posting was found that credits any invented perennial/refuge/fish constant outside the disclosed provisional lot metadata.

## Validation performed

- Seven documents written under `testing-readiness/product-boundary-probe/`; no other file changed.
- All findings are **source-verified** by direct reads and symbol searches. **No runtime probe was executed** — Bun is not on `PATH` and Node 26 TS imports hit intermittent `EIO` errors. No live provider was called.
