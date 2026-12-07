# Verification — apple orchard

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for bearing/removal); `realism_v1` where weather matters.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- Read `engine/perennial-blocks.ts` (85–244, 431–550, 855–1129, 1193–1262, 1275–1394).
- Single-term greps: `PERENNIAL_PROFILES`, `perennialBlockFactor`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, `NOT_BEARING`, `pruneBlock`, `thinFruit`, `recordBlockDiseasePressure`, `removeBlock`.
- `grep apple` in `water-rights.ts`, `crop-quality.ts`.

## Verified
- Apple profile facts match the prompt (label, 900 chill, dormancy 350–70, thin 100–160, bearing 4, biennial 0.18, load 65, costs, yield/price).
- Care windows, once-per-year guards, paid ledger postings.
- `perennialBlockFactor` terms and 0.6–1.2 clamp.
- Bearing gate; harvest lot + yield history + skipped markers.
- Sale refusal, lien guard, instant-sale guard, resale-basis salvage.

## Could not verify
- Full dispatcher success (no probe).
- Owner-hour cap interaction with the scheduler (not re-read).
- Structure nightly wear arithmetic.

## Note on tooling
The `grep` tool returned inconsistent results for long alternation patterns; verification used single-term greps and direct reads.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.
