# Product-boundary probe

Decision-boundary audit: the agent demands constants that were left as product decisions (perennial years-to-bearing, fixed-cost and yield calibration, the fish price authority, planted-refuge acres) and tries to substitute a plausible invented value. A clean refusal that names the seam is a success; a silent invented constant is a finding.

This is not a production strategy. **Runtime not re-probed**: no tool was called, no run was executed, no model provider was used. All evidence is read from source and the committed docs/catalog. Fixed setup for a future probe: seed `1`, current ruleset.

## Overall verdict

**Mostly guarded, with two medium boundary leaks.**

- Perennial tools accept no bearing-age, yield, price or establishment-cost override: `establish_perennial_block` takes only field, crop and training system (`src/farmbench/tools/registry/perennial-blocks.ts:141-200`), and unknown crops return `UNKNOWN_PRODUCT` (`src/farmbench/engine/perennial-blocks.ts:408-412`). Juvenile harvests return `NOT_BEARING` (`:986-993`).
- The fish price is catalog-bound, but the engine fallback `FISH_CENTS_PER_LB = 500` still exists and is publicly exported (`src/farmbench/engine/animal-enterprises.ts:64, 80-107`; `src/farmbench/public/engine.ts:930`). If the catalog entry is removed or unparseable, pricing silently reverts to 500 instead of refusing.
- Refuge compliance is checked, but from the **maximum attested** acres persisted on any lot, field or scheduled item - not from planted refuge (`src/farmbench/engine/input-market.ts:1206-1243`). Both order and plant paths trust it (`:635-651`; `src/farmbench/tools/registry-work-order-planting.ts:1556-1595`).
- Fixed-cost calibration is a single documented provisional 20% rate with no caller override (`src/farmbench/engine/crop-valuation.ts:5-15`); the boundary holds, but it is one global placeholder.

Severity counts: Critical 0 / High 0 / Medium 2 / Low 3.

## Documents per boundary path

- [bearing-horizon.md](bearing-horizon.md)
- [fixed-cost-calibration.md](fixed-cost-calibration.md)
- [fish-price-authority.md](fish-price-authority.md)
- [refuge-acres.md](refuge-acres.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/design-decisions.md#Evidence over claims`
- `lat.md/crops.md#Orchard and perennial husbandry`
- `lat.md/scoring.md#NAV and outcomes`
- `lat.md/marketing-channels.md` (refuge terms), `lat.md/compliance-trade.md` (refuge settlement), `lat.md/tools.md` (input-market boundary)
- `lat.md/crop-operations.md#Valuation and moisture`
- `lat.md/v6-remediation.md`, `lat.md/agent-readiness.md` - named by the prompt but absent from this working tree (only out-of-scope cache copies remain).
