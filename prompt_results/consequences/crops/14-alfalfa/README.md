# Consequence audit — alfalfa

Scope: the `alfalfa` perennial stand, the forage cutter/bale loop, rain and moisture damage, stand
decline across years, forage buyers and the hay store. Runtime behaviour was **not re-probed**.

Target folder note: the prompt names `prompt_results/consequences/crops/alfalfa/`; this run was
written to the overnight batch target `14-alfalfa/`.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified
farm", observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, 365-day horizon (730+ for stand-age and year-boundary claims),
`realism_v1` for zone/weather seams. Evidence: **source-verified**, **committed-artifact**,
**historical**. No **runtime-probed** claims. No tests, lint, typecheck, `lat check`, probe or
provider was run.

## Overall verdict

**Partially functional.** Perennial persistence is real (the stand survives day 365 until a
four-year stand life expires), cuts regrow, forage grade and hay storage decay are wired, and wet
bales carry a combustion draw. But late-seeding is priced on a run-day vs Jan-day mismatch, the
stand-age factor is applied twice at harvest, and the published 0.65 floor cannot be reached
inside the stand's life.

### Technical vs economic

- Technical: supported for perennial stand persistence, cut/regrow, grade and storage; partial for
  establishment timing and stand-age accounting.
- Economic: plausible, not re-probed (6 t/ac ceiling, 15,000¢/t reference, 0.8 contract fallback,
  US No.1/No.2/sample discounts 0/2/15%).

## Key source-verified anchors

- Catalog `catalog/data/crops/alfalfa.json`: GDD 5/30/1000 `per_cut`, seed Aug 10–Sep 10, harvest
  months [5,6,8,9], 6 t/ac, 15,000¢/t, 17.5 lb/ac, 0.5 stand fraction.
- Establishment: `crop-quality.ts#alfalfaEstablishmentFactor` (`:571`), caller
  `crop-completion.ts:1049-1053`.
- Stand age: `crop-quality.ts#alfalfaStandAgeFactor` (`:592`), `#alfalfaForageQuality` (`:598`),
  daily caller `agronomy.ts:2001-2007`, harvest caller `crop-quality.ts:981`.
- Persistence: perennial valuation `crop-completion.ts:1091,1156,1815-1822`; expiry
  `agronomy.ts:1385-1390`.
- Value: `crop-valuation.ts#perennialStandValueCents` (`:75`).
- Hay/forage: `forage.ts` (`FORAGE_CROPS.alfalfa` 18% target, 92 quality, 6,000 kg/ha);
  `grain-handling.json` alfalfa safe 15–18%, severe 22%, holding 24–48 h; wet-bale combustion
  `forage.ts:153-159,731-743`.
- Sale: `market-sale-paths.ts#settledLotPriceCents`, `grade-discounts.ts#GRADE_DISCOUNTS`.
- Contract: `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes alfalfa (`:1062`).

## Severity counts

Critical 0 · High 0 · Medium 2 · Low 2.

## Coverage caveats

No runtime probe; multi-year stand behaviour is source-derived, not observed.
