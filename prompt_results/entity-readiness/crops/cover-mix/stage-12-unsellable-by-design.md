# Stage 12 — Unsellable and failed output — explicit

**Result: not functional.** The benchmark does not state and enforce "no sale"
uniformly: one live outlet mints cash from a cover-mix lot.

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Plain-language disclosure in tools | `src/farmbench/tools/registry/observability.ts#getCropGuide` (`coverMixBulletin`: `unsellable: true`, `harvestMeans`, `economicLoop`, note) and `#getFieldStatus` bulletin | source-verified |
| `settledLotPriceCents` refuses null base price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (lines 605–623) | source-verified |
| `buildSettlementTicket` has no crop guard | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |
| `assertStateInvariants` has no cover-specific money guard | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (no `cover_crop`/`cover_mix` match) | source-verified |
| `CONTRACT_FALLBACK_FACTOR` set excludes cover_mix | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` | source-verified |
| Failed/early termination reduces N (whole-field stand) | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (`biomassFraction` scaling) | source-verified |
| Failed/early termination still earns flat credit (companion) | `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |
| Cash minted via forage bale sale | `src/farmbench/engine/forage.ts#baleForage`; `src/farmbench/tools/registry/markets.ts#sell_forage` | source-verified |

## Complete trace

- **Exposed/Reachable:** the disclosure is good in the read tools, but a
  `manage_forage` schedule + `sell_forage` call sequence is all an agent needs to
  realize cash from the cover crop.
- **Executed/Effective:** `harvestToInventory` and `settledLotPriceCents` (grain
  path) correctly refuse the crop, but `sell_forage` bypasses both by relabelling
  the biomass as `productId: 'hay'` with `cropId: 'hay'` at settlement.
- **Settled/durable:** the bale sale posts cash and crop-sales revenue once; no
  invariant detects that the underlying lot came from an unsellable crop.
- **Failure paths:** whole-field N scales with biomass, so poor biomass reduces the
  N credit, but the 5,000¢/ac service credit is flat (CM-08) and the companion
  path's N is flat (CM-02). Winterkill that prevents termination yields no service
  credit (the posting is inside `applyCoverTermination`), which is correct.

## Findings

- **CM-01 (Critical):** an unsellable crop is sold for cash — a money-mint-class
  defect and a direct contradiction of the entity's defining property.
- **CM-08 (Low):** flat service credit independent of biomass; poor stands still
  earn the full 5,000¢/ac when termination is completed.
- **CM-02 (High):** failed/early intercrop termination still banks the full flat N
  credit and residue.
- **Disclosure gap:** no tool states that an interseeded cover earns *no* service
  credit; the guide's bulletin says the opposite in general terms. Folded into
  CM-02's fix.
