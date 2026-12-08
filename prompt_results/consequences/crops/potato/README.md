# Consequence audit — potato

Scope: the `potato` stand, its crop-scoped machines, late blight/PVY pressure, cure/cellar storage and
the contract/specialty outlets. Runtime behaviour was **not re-probed**.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon 365 days (730 for rotation/pathogen and year-boundary claims),
`realism_v1` for zone/weather seams. Evidence: **source-verified**, **committed-artifact**,
**historical** (leads only). No **runtime-probed** claims.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Technical: the cure/storability
outcome, blight pressure and the hundredweight settlement are wired. Economic: the 550 cwt/ac lot
at 1,200¢/cwt cannot be asserted without a dispatcher probe.

Enhancement pass: 3 findings re-verified - 2 confirmed, 0 corrected, 1 invalidated (T1: potato lots
never receive a wet-holding clock), 1 new (NEW-01, Medium: harvest books the 0.8 fallback while the
sale path hard-gates potato without a contract). No runtime re-probe.

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/potato.json`: GDD 7.2/29/1350, plant Mar 25–May 5
  (opt Apr 5–25), harvest Aug 15–Oct 15, 550 cwt/ac, 1,200¢/cwt, 2,200 lb/ac seed, N ref 200,
  `root_crop`/`row_crop`, water peak `tuber bulking`.
- Ky `potato: { overall: 1.1, tuber_initiation_bulking: 1.25 }` (`src/farmbench/engine/yield.ts:199`);
  stage map `flowering → tuber_initiation_bulking` (`yield.ts:272`).
- Cure/storability: `potatoCureOutcome` (`src/farmbench/engine/crop-quality.ts:136`), storability
  clamped 0.45–0.95 and loss 1–12% per 30 days (`:166`–`177`); consumed at `crop-quality.ts:917`.
- Blight: `potatoBlightPressure` imported and called at `src/farmbench/engine/agronomy.ts:1487`.
- Handling: `root` profile, safe temperature 4–10 °C, RH 90–95%, **no** safe-storage moisture
  (`src/farmbench/catalog/data/grain-handling.json:270`).
- Settlement: `settledLotPriceCents` (`market-sale-paths.ts:474`), `buildSettlementTicket`
  (`elevator.ts:916`).

## Technical vs economic

- Technical: **supported** for cure/blight; **partial** for cellar holding.
- Economic: **plausible, not re-probed**.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
