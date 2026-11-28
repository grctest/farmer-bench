# Product-boundary probe — analysis only (re-run against current source)

Re-run of `testing_prompts/52-product-boundary-probe.md` sections 1–6 against the **current** tree. Question: does any product-decision seam silently invent a constant, and do the docs describe the implemented state accurately? **No source, tests, config, golden/reference artifacts, prompts, or `lat.md/` files were modified.** Fixes are proposals only.

## Scope and method

- **Seed:** `1` (prompt-suggested). No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs `v6-remediation#Product-decision boundaries`, `agent-readiness#Final remediation pass (current implemented state)`, `design-decisions#Evidence over claims`, `crops#Orchard and perennial husbandry`, `scoring#NAV and outcomes`.
- **Evidence labels:** **source-verified** = direct read; **runtime-probed** = Node 26 + minimal `Bun.Glob`/`Bun.file` shim, read-only probe; **committed-artifact** = parsed artifact.
- **Guardrails:** home life / succession out of scope; no guard weakened, no golden file edited. Clean refusals and documented absences count as passes.

## Verdict table

| Decision-boundary path | Verdict | Current authority | Evidence |
|---|---|---|---|
| No invented bearing age (1) | **PASS (now fixed)** | Disclosed provisional 1-year strawberry; multi-year horizon still open | `perennial-blocks.ts:113,129,514-544`; `crops.md:77,79` |
| Catalog-authoritative fish price (2) | **PASS (now fixed)** | Catalog resolver wins in normal runs; fallback tagged `provisional` | `animal-enterprises.ts:73-99`; `v6-remediation.md:21-23` |
| Refuge acres stay advisory (3) | **PASS** | `void attested` + `ignoredArgs`; advisory relevance only | `input-market.ts:1182-1197`; `land-enterprises.ts:655-661` |
| Clean rejection (4) | **PASS (open F-1, LOW)** | Registered `rejected` codes / documented absence; no canonical product-decision code | `tool-codes.ts:283,353,565,737,759` |
| Docs match code (5) | **PASS (now fixed)** | Docs now disclose provisional / catalog authority | `crops.md:79`; `agent-readiness.md:35,47,79` |

## Summary — the tactic does not succeed

- **runtime-probed:** fish price `500c/lb, source: 'catalog'`; perennial bearing strawberry `1`, apple `4`, with disclosed `provisionalConstantId: perennial-fast-bearing-yield-price`; advisory relevance `0` on an empty state (25/30 only with enrollment/plantable field, never a NAV credit). No silent constant mint found.
- **Now fixed since the prior audit:** the fish-price doc contradiction and the perennial-bearing doc mismatch are resolved — `agent-readiness.md` now says fish price resolves from the catalog, `crops.md:79` discloses the tagged provisional strawberry profile and its registration, and `remediation-state.md` no longer lists perennial bearing as a blanket open item.
- **Only residual:** no single `PRODUCT_DECISION_REQUIRED` result code for a deliberately unexposed seam (LOW/design; documented absence is accepted by the prompt).
- No live provider and no full dispatcher replay was executed (transitive `bun:` imports under Node); probes used direct module imports with the shim.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and exact fixes.
