# Gate 3 — Progressive and bounded

**Verdict: pass (source-verified).** Swine degradation runs through the same clamped settlement as other herds, with species-specific terms.

| Quantity | Growth | Clamp / cap | Source |
|---|---|---|---|
| Housing density | head / 100 | cap enforced at buy/housing; welfare space points fall at 0.6/0.85/1.0× | `livestock-constants.ts#HERD_HOUSING_CAPS`; `livestock-welfare.ts#herdWelfare` |
| Overstock mortality | density over cap | `overstock * 0.005 / 365` added | `livestock-tick-helpers.ts#settleMortality` |
| Ration gap | missing components | output multiplier floors by missing lines (forage-only 0.5, substitute 0.75, non-dairy `0.85/0.6` yield cut) | `livestock-ration.ts#evaluateRation`; `livestock-husbandry.ts` |
| Bunk crowding | shortfall share | intake discount `≤ 0.35` | `livestock-ration.ts#assessBunkSpace` |
| Water shortfall | reserve vs need | sufficiency `0..1`; shortfall mortality `(1-feed)*0.02 + (1-water)*0.035` | `livestock.ts#updateLivestock` |
| Heat | tMax ≥ 32 | `heatFactorForHerd` banded factor; thermal multiplier `0.75..1.25` | `livestock-ration.ts#heatFactorForHerd`; `livestock-tick.ts` |
| Cold-wet piglets | newborn, open/wet bedding | bounded head loss share and health penalty | `livestock-ration.ts#assessColdWetNewborn` |
| Creep chilling | un-warmed creep | bounded piglet loss head | `livestock-ration.ts#assessCreepZone` |
| Disease severity | seeded draw | severity `0.3`, 14 days, quarantine; prevalence recovery decay `0.1` | `livestock-disease.ts#advanceHerdDisease`; `livestock-tick.ts#WITHIN_HERD_MORTALITY_CAP` |
| Mortality debt | fractional accumulation | `[-0.999, 0.999]` | `livestock-tick-helpers.ts#settleMortality` |
| Manure | per head per day | stored against facility capacity; field application capped by zone acres | `manure-storage.ts`; `crop-zone-commit.ts#applyPenManureZoneSpread` |
| MMP penalty | annual fee × late pct | `MMP_LATE_PENALTY_CAP_CENTS` | `compliance.ts#sweepMmpDeadlines` |

No instant reset or unbounded integer was found; head loss is integer and debt is bounded. Evidence class: source-verified; no seeded run.
