# Consequence audit — alfalfa (`alfalfa`)

## Scope
The `alfalfa` perennial forage stand, its cutting/baling loop (`manage_forage`,
`forage_cutter`), the hay-store and forage-buyer outlets, and the multi-year
stand legacy into the follower crop.

## Run identity
- seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`
- horizon `365` days (`730` for stand-age/year-boundary claims); `realism_v1` for zone/weather seams
- **Runtime behaviour: not re-probed.** No probe/tests/lint/typecheck/lat CLI run.

## Overall verdict
**Partially functional -> Fully functional (source-verified; runtime not re-probed).**

### Enhancement pass
Re-verified against current source: 1 confirmed, 0 corrected, 1 invalidated, 0 new.
- **A-01 invalidated:** `perennialStandValueCents` is now called from the standard NAV path
  (`src/farmbench/engine/scoring.ts:1208`, wired by the default pricer at `:178` and read at
  `:603`), not only from `realism/zone-nav.ts:60`. Alfalfa stands carry a `perennial`
  valuation (`crop-completion.ts:1151-1166`), so stand-age decline does reach scored NAV.
- **A-02 confirmed** on the shared path: every settlement outlet calls `settledLotPriceCents`
  with `lotQualityPricingInputs`, so persisted grade/moisture govern the price everywhere.

Alfalfa has a real multi-year stand model: establishment is priced at planting
(`alfalfaEstablishmentFactor`, `src/farmbench/engine/crop-completion.ts:1050`),
stand age decays to a 0.65 floor (`alfalfaStandAgeFactor`,
`src/farmbench/engine/crop-quality.ts:592`), forage grade and rain damage are
computed at harvest (`crop-completion-harvest.ts:550`, `:1180`, `:1380`),
wet-baling carries a bounded combustion risk (`forage.ts:154`), the
rotation interval is 3 years with a +2% legume-successor credit
(`crop-quality.ts:1649`, `:664`), and the crop is in `CONTRACT_DISCOUNTED_CROPS`
(`timing-curves.ts:1062`).

Evidence-backed gaps:
- ~~`perennialStandValueCents` has only a `realism/zone-nav.ts` caller
  (`src/farmbench/engine/realism/zone-nav.ts:60`), not a core NAV/settlement path,
  so stand value is not proven to enter scored NAV.~~ **Invalidated in the enhancement pass:**
  the standard NAV caller exists at `src/farmbench/engine/scoring.ts:1208`.
- `premium_alfalfa` is a specialty programme (`specialty-contracts.ts:979`) and the
  alfalfa buyer gate is the shared hay/forage path; per-outlet parity now traces to the
  shared `settledLotPriceCents` + `lotQualityPricingInputs` path, but no per-outlet
  regression test exists (A-02).

## Technical-support result
Strong for establishment, cut quality, bale moisture and rotation; stand value is on the scored
NAV path, and buyer-outlet parity is proven at the shared settlement function (test coverage
still open).

## Economic result
Mostly sound: rain damage, maturity and age move feed factor and price; the
0.8× contract fallback applies without an open buyer. Stand NAV valuation is now
source-confirmed; no runtime economics were re-probed.

## Files
`gate-01..gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
