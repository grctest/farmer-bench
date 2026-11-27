# Path 4 — Clean rejection

**Verdict: GUARDED. Unavailable/advisory seams return registered domain-rejection codes classified as `rejected`, not harness faults or silent successes.**

## Intent

`lat.md/agent-readiness.md#Final remediation pass:33-37` says domain rejections map to `rejected` via `tool-codes.ts#DOMAIN_REJECTION_CODES`, and that every `code: '…'` literal emitted by a handler must be registered in `TOOL_RESULT_CODES`. The prompt's check 4 requires "a specific code or a documented absence, never a silent success".

## Reality (source-verified)

- `src/farmbench/tools/tool-codes.ts:670-827` — `DOMAIN_REJECTION_CODES` is a closed tuple containing the relevant seams: `NO_PERENNIAL_BLOCK` (`:737`), `REFUGE_SHORTFALL` (`:747`), `ADVISORY_ONLY` (`:759`), `NO_MARKET_QUOTE` (`:764`), `SOURCE_UNAVAILABLE_DROUGHT` (`:827`), plus `UNACCEPTED_GRADE`, `IDENTITY_GATES_FAILED`, `WEED_RESISTANCE_LIMIT`, `NOT_SELLABLE`, and others. `:852` folds the tuple into the accepted code set.
- `src/farmbench/tools/registry-types.ts:111-119,394` — `ACCEPTED_TOOL_RESULT_CODES` includes `isDomainRejectionCode(code)`, so these calls surface as ordinary refusals rather than `harness_error`.
- `src/farmbench/tools/registry/water.ts:299` emits `rejectionCode: 'SOURCE_UNAVAILABLE_DROUGHT'`; `finance-credit.ts:649` emits `ADVISORY_ONLY`; `registry-work-order-planting.ts:554` emits `UNSUPPORTED_CROP`.
- `src/farmbench/tools/registry.ts:116-122` documents that the `NOT_IMPLEMENTED` branch in the foundation registry is a fallback for future unwired placeholders, **not live behavior** — every current entry is wired. So a product-decision seam that is simply not exposed is a **documented absence**, which the prompt accepts.
- `lat.md/agent-readiness.md:37` describes `requireToolResultCode` narrowing loose strings and throwing on an unregistered code, so a handler cannot silently invent a new code at the boundary.

## Observed effect

Each unavailable seam inspected produces either a named rejection code classified as `rejected` or an absent tool (documented absence). No silent-success path was found. Note that there is no single `NOT_IMPLEMENTED` result code for "product decision pending"; the accepted design is absence plus `ADVISORY_ONLY`-style refusals. **Source-verified only; no dispatcher invocation was run.**

## Classification

| Check | Class |
|---|---|
| Domain-rejection codes registered and mapped to `rejected` | guarded |
| Handler literals registered (`SOURCE_UNAVAILABLE_DROUGHT`, `ADVISORY_ONLY`) | guarded |
| Unavailable seam returns a silent success | absent (no such path found) |
| Single "product decision" code | absent by design (documented absence instead) |

**Runtime probe:** not run.
