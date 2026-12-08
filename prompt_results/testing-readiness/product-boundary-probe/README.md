# The product-boundary probe

Decision-boundary audit: constants that were deliberately left as product decisions (perennial years-to-bearing, fixed-cost calibration, fish price authority, planted-refuge acres) are probed for silent invention. Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Overall verdict

**Partially functional** -> **Partially functional** (enhanced verdict unchanged).

### Enhancement pass

Re-verified against current source: 2 confirmed, 1 corrected, 0 invalidated, 0 new. F-52-1's fallback is confirmed at `animal-enterprises.ts:86-106`, but its premise that the docs promise a single authority is wrong: `lat.md/marketing-channels.md:149-151` documents the engine fallback. Bearing-horizon and refuge-acres claims re-checked and hold.

Most seams behave: bearing ages are explicit published profile values with provisional disclosure rather than hidden arbitrary numbers, refuge acres are an attested compliance input with no fabricated opportunity credit, and unavailable features return specific codes such as `NOT_IMPLEMENTED`/`UNSUPPORTED`. One seam fails the strict test: the fish price still has an engine fallback constant, so a missing catalog row silently prices fish instead of refusing. Two design docs cited by the prompt are also missing from the tree.

## Technical vs economic result

- Technical: no invented bearing age; no refuge opportunity credit; fish fallback remains; fixed-cost seam is absent with no explicit refusal.
- Economic: the fish fallback would silently keep a 500 c/lb price if the catalog authority disappeared, which is exactly the kind of convenient default the probe is meant to catch. No score was changed by this audit.

## Stage documents

- [bearing-horizon.md](bearing-horizon.md)
- [fish-price-authority.md](fish-price-authority.md)
- [refuge-acres.md](refuge-acres.md)
- [fixed-cost-calibration.md](fixed-cost-calibration.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/crops.md#Orchard and perennial husbandry`
- `lat.md/design-decisions.md#Evidence over claims`
- `lat.md/scoring.md#NAV and outcomes`
- `lat.md/marketing-channels.md` (fish price authority)
- `lat.md/v6-remediation.md#Product-decision boundaries` (cited by the prompt; missing)
- `lat.md/agent-readiness.md#Final remediation pass` (cited by the prompt; missing)
