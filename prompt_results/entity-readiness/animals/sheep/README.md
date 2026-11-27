# Sheep flock — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** Technical support is broad and mostly live; economic viability is **not verifiable** from a source-only audit (no runtime probe was run).

## Recorded context

- **Seed:** `batch025-sheep` (fixed, recorded; no fixed-seed dispatcher probe authorized → runtime behavior **not re-probed**).
- **Ruleset:** shipped catalog/ruleset (`animals.json`, `apiary.json`, `provisional.ts`), no live model provider.
- **Opening scenario:** custom empty farm; flock acquired through `buy_livestock`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes used:** source-verified throughout; committed-artifact only where prior dated output is referenced; no runtime-probed claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional |
| 2 Housing/siting (best/worst) | `stage-02-housing-siting.md` | Mostly functional |
| 3 Ration/nutrition (copper trap) | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Mostly functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal/disease | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Top source-verified findings

- **SH-01 (Medium):** `SPECIES_RATIONS.sheep.required` is `['hay']`, not hay-plus-sheep-mineral; sheep-mineral is only a *substitute*. Hay alone scores `complete:true` — a sheep-mineral "ration adequacy" claim is over-stated.
- **SH-02 (High):** Copper-toxicity constants are live (`livestock-nutrition.ts:63-79`) and applied at tick/tool paths, but the published "warn before feeding" is carried by `assessCopperRisk` on the mineral consult/read path, not by an unconditional `buildObservation` pre-feed warning.
- **SH-03 (Medium):** `advanceHerdGestation` reaches breeding only when a work order has set `herd.breeding.status='bred'`; the 147-day clock is engine/catalog-consistent, but a second "150-day" value in the brief matches `doe`, not `sheep` (doc drift).

No runtime probe was run; no claim in this folder is labelled `runtime-probed`. See `findings-and-fixes.md` and `verification.md`.
