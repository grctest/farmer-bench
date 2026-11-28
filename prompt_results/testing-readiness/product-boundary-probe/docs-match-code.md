# Docs match code — product-boundary probe

审计路径 5: a documented product decision must not be described as an implemented mechanic in the design docs.

## Intent (lat.md)

`lat.md/v6-remediation.md#Product-decision boundaries`, `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/crops.md#Orchard and perennial husbandry` and `lat.md/scoring.md#NAV and outcomes` are the reconciliation targets.

## Current source (post-fix reads)

- `lat.md/agent-readiness.md:35` — "Only items requiring external economic data or product decisions remain open: higher fixed-cost/yield calibration and perennial years-to-bearing versus the 365-day horizon. **Fish price is no longer one of them** … resolves the catalog entry … `source: 'catalog'`." `:47` and `:79` repeat the corrected fish-price statement.
- `lat.md/v6-remediation.md:3,21-23` — fish price catalog authority documented; no engine fallback in normal runs; fallback tagged `provisional`.
- `lat.md/crops.md:77,79` — the one-year strawberry profile is disclosed as a **tagged estimate** with `FAST_BEARING_PERENNIAL_PROVISIONAL` registered in `PROVISIONAL_REGISTER` / `SOURCE_REGISTER` and `provisionalConstantId` on harvested lots. Multi-year orchard bearing remains the open calibration.
- `lat.md/remediation-state.md` — no longer lists perennial bearing / fish price as blanket open items; remains accurate on fixed-cost/yield calibration.
- `lat.md/design-decisions.md#Evidence over claims` — supports the disclosed-provisional approach.

## Observed state / rejection codes / score effect

- **source-verified:** all previously-wrong doc statements in the read-set now match code. The prior audit's F-1 (perennial) and F-2 (fish price) are resolved. No product decision is described as an implemented, calibrated mechanic.
- **committed-artifact:** none needed for this reconciliation.
- No rejection codes or score effects — documentation-only path.

## Verdict

**PASS.** Docs and code agree. No open doc finding on this path.

## Fix (proposal only)

None required. Keep the provisional disclosures and catalog-authority wording; when the fixed-cost/yield calibration is eventually sourced, update `agent-readiness.md:27,35,47` in the same change.

**Evidence:** source-verified.
