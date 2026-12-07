# Stage 11 - Resale and NAV

**Verdict: Partially functional.** The cooler is counted **twice** in NAV and a sale
leaves a ghost infrastructure asset.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Structure basis in NAV | `collectRawSums` sums `structureNavBasisCents` for every structure - `src/farmbench/engine/scoring.ts:584-588` (source-verified) |
| Infrastructure asset basis added on top | `+ infrastructureAssetNavCents` where that value is `infrastructureRegistrationCostCents(kind) * condition` per asset - `scoring.ts:582,589`; `src/farmbench/engine/scoring-nav-helpers.ts:35-47` (source-verified) |
| Cooler asset basis | `infrastructureRegistrationCostCents('flower_cooler')` = 400,000c - `infrastructure-service.ts:85-94` (source-verified) |
| Cooler structure basis | `resaleValueCents`/`fullResaleValueCents` = 500,000c - `infrastructure-assets.ts:611-612` (source-verified) |
| Net effect | 900,000c NAV for a 400,000c build (source-verified arithmetic) |
| Resale | `sell_structure` prices `structureSaleGrossCents`/`auctionSettlement` - `structures.ts:195-244` (source-verified) |
| **Ghost asset** | Sale removes only the `structures[]` row; `flower_cooler_asset` stays in `extendedSystems.infrastructure.assets` - `structures.ts:254-285` (source-verified) |
| **No referential invariant** | `assertStructureReferences` checks only machine lay-up sheds - `state/invariants.ts:720-730` (source-verified) |

## Trace

Build: structure 500,000c + asset 400,000c = NAV 900,000c. Sale: cash proceeds for
the structure, structure row removed, but the 400,000c asset remains and continues to
require inspection. No invariant detects the dangling `infrastructureAssetId`. See
F-C1 and F-C9.
