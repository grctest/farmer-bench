# Clean rejection — product-boundary probe

审计路径 4: each unavailable seam must return a specific code or a documented absence, never a silent success.

## Intent (lat.md)

`lat.md/error-model.md#Tool result codes` and `lat.md/tools.md` describe a closed tuple of well-formed refusals surfaced as `rejected` rather than `harness_error`. `lat.md/design-decisions.md#Evidence over claims` requires a clean refusal for product-decision seams.

## Current source

- `src/farmbench/tools/tool-codes.ts:283` — `NO_PERENNIAL_BLOCK` registered; `:565,759` — `ADVISORY_ONLY`; `:353` — `NOT_IMPLEMENTED` (documented non-live placeholder branch in the registry); `DOMAIN_REJECTION_CODES` also includes `REFUGE_SHORTFALL`, `SOURCE_UNAVAILABLE_DROUGHT`, etc.
- `src/farmbench/tools/registry.ts` and `registry-types.ts:111-119,394` — an unexposed seam has no tool registration, producing a documented absence (unknown tool) rather than a silent success.
- `lat.md/agent-readiness.md:37` describes `DOMAIN_REJECTION_CODES` mapping domain refusals to `rejected` via `isDomainRejectionCode`.
- **Open F-1 (LOW/design):** no single canonical `PRODUCT_DECISION_REQUIRED` code exists for seams deliberately left as product decisions; callers distinguish "no tool" from "refused" by different mechanisms.

## Observed state / rejection codes / score effect

- **source-verified:** unavailable seams produce registered `rejected` codes or a documented absence; no `harness_error` or silent success was found for a product-decision seam.
- **runtime-probed:** a full dispatcher-level tool probe was not executed (transitive `bun:` imports under Node); conclusion is source-verified.
- **Score effect:** none — refusals do not mutate state or post ledger entries.

## Verdict

**PASS with open F-1 (LOW).** Clean rejection holds; the missing single product-decision code is a readability nicety, not a defect — the prompt explicitly accepts a documented absence.

## Fix (proposal only)

Optionally add `PRODUCT_DECISION_REQUIRED` to `DOMAIN_REJECTION_CODES` / `TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts` and use it for the few deliberately unexposed seams, with a boundary-inventory test update. Do not change live behavior without operator approval.

**Evidence:** source-verified.
