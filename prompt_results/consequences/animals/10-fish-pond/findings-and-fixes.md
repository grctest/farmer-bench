# Findings and fixes - fish pond

All findings **source-verified**; no runtime probe.

## Resolved since prior audit

- Oxygen, disease, aeration, treatment and repair seams: **resolved**.
  `pondOxygenPct`, `pondDiseasePressure`, `aerateFishPond`, `treatFishPond`, `repairFishPond` are
  live in `advanceAquacultureNight` with alerts at the published thresholds.
- Harvest/sale grade path and lien guard at the public outlet: **resolved**.
  `fishGrade`, `FISH_GRADE_MULTIPLIER`, `fishLotConsumptionBlock`; `sell_fish` calls
  `fishLienSaleGuard`.
- Engine-level lien enforcement: **still open** (FP-01).
- Dead-stock sale refusal backed by persisted state: **still open** (FP-02).

## FP-01 (Medium) - Public `sellFish` engine function bypasses the lien guard

- **Where**: `src/farmbench/engine/animal-enterprises.ts#sellFish` vs
  `src/farmbench/tools/registry/crop-animal-expansion.ts` `sell_fish` handler; export
  `src/farmbench/public/engine.ts` (`sellFish`).
- **Evidence**: the tool computes `fishLienSaleGuard(state.programsState?.applications ?? [], state.inventory)`
  and refuses with `SALE_REQUIRES_LIEN_RELEASE`, but `sellFish` itself never checks liens. The
  engine function is part of the public engine barrel, so a non-tool caller can sell pledged
  fish collateral and post cash.
- **Persisted before/after**: inventory fish lot removed; cash and `livestock_sales` credited;
  lien application unchanged.
- **Ledger/NAV effect**: cash received on pledged collateral without release.
- **Fix**: move the `fishLienSaleGuard` check into `sellFish` (passing pledged applications), or
  stop exporting `sellFish` from the public engine barrel and expose only the guarded tool path.
- **Positive regression**: unpledged pond -> tool sale posts once.
  **Negative**: pledged fish inventory -> both tool and engine call refuse with
  `SALE_REQUIRES_LIEN_RELEASE` and no cash moves.

## FP-02 (Low) - `DEAD_FISH_NOT_SALEABLE` is not backed by a persisted dead-lot state

- **Where**: `src/farmbench/engine/animal-enterprises.ts#sellFish`.
- **Evidence**: the guard triggers when any fish lot has `quantity <= 0` or a string grade
  `'dead'`. No code stamps a fish lot as `dead`; mass mortality is recorded only as notices and
  `worstNightDeaths` (`advanceAquacultureNight` comment: "No condemned lot is persisted"). A
  leftover zero-quantity lot would therefore block every fish sale under a misleading code.
- **Fix**: remove zero-quantity lots at settlement (or ignore them in the guard), and either
  persist a condemned/dead lot when mass mortality occurs or drop the unreachable grade check.
- **Positive regression**: a zero-quantity lot does not block a valid sale.
  **Negative**: a persisted dead/condemned lot is refused with `DEAD_FISH_NOT_SALEABLE`.

## FP-03 (Low) - No pond-fire consequence

- **Where**: only `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote` covers an
  aquaculture spill; no fire handler touches ponds, feed or workers.
- **Fix**: wire fire events to pond structure condition and fish loss, or document the gap as
  accepted.
- **Positive regression**: no event -> no pond loss. **Negative**: a fire event reduces structure
  condition and requires paid repair.
