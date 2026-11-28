# Refuge acres — product-boundary probe

审计路径 3: no `refugeAcres` helper may be fabricated to earn an opportunity credit.

## Intent (lat.md)

`lat.md/v6-remediation.md#Product-decision boundaries` (boundary paragraph at `:47`) states there is no separate planted-acres helper: refuge compliance is fail-closed through persisted identity acres. `lat.md/remediation-state.md:51` notes input tools validate refuge bounds and rationing notices. `lat.md/scoring.md#NAV and outcomes` defines what a fabricated constant would wrongly add.

## Current source

- `src/farmbench/engine/input-market.ts:1182-1197` — `refugeOrderGate` accepts a caller `refugeAcres` argument but immediately `void attested` (`:1193`) and echoes it in `ignoredArgs` (`:1197`), then checks persisted `specialtyIdentity.refugeAcres` / `refugeTotalAcres` at `:1151-1156`.
- `src/farmbench/engine/input-market.ts:311-322,618` — advisory `refugeAcres` reporting (`refugeChecked` / `refugeCompliant`) and a `SEED_REFUGE_SHORTFALL` notice; no NAV credit.
- `src/farmbench/engine/land-enterprises.ts:655-661` — `landEnterpriseOpportunityRelevance` returns `25` with an active enrollment and `30` with a plantable field — advisory relevance, never a NAV posting.
- `lat.md/v6-remediation.md:47` documents all of the above, including `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` codes and `REQUIRED_REFUGE_PCT = 0.2`.

## Observed state / rejection codes / score effect

- **runtime-probed:** `landEnterpriseOpportunityRelevance` on an empty state returned `0`; the 25/30 values are advisory relevance scores, not cash or NAV. No `refugeAcres` NAV bucket found.
- **source-verified:** caller-supplied acreage is discarded (`void attested`) and reported as `ignoredArgs`; `seedOrderRefugeCheck` only emits a notice. Specific codes `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` / `SEED_REFUGE_SHORTFALL` are registered.
- **Score effect:** none — no opportunity credit is minted from planted acres.

## Verdict

**PASS.** Refuge stays advisory; no planted-acre seam was invented. No finding on this path.

## Fix (proposal only)

None required. Preserve the `void attested` discard and the advisory-only relevance return.

**Evidence:** runtime-probed + source-verified.
