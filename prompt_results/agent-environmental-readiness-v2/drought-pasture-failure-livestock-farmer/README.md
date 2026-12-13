# Drought and pasture failure - agentic readiness audit

Lens: can an AI agent run a 365-day season through the public tool surface
during declared drought - detecting the declaration, carrying the raised
per-head water demand, tracking withering pasture, drawing feed reserves and
filing forage disaster aid - and does the year reward preparation?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Drought status, water demand, pasture state, reserve cover | `observe-views.ts`, `foundation.ts#herdStatus`, `events.ts#droughtActiveForState` |
| [02-drought-declaration.md](02-drought-declaration.md) | `createLivestockSystem`, `isEventActive` drought flag, event wiring | `livestock.ts:377`, `events.ts:460-482`, `catalog/data/events/events.json` |
| [03-water-demand.md](03-water-demand.md) | Per-head demand multiplier, reserve consumption | `livestock-tick-helpers.ts#herdSufficiency`, `livestock.ts#updateLivestock` |
| [04-pasture-failure.md](04-pasture-failure.md) | `isPastureGrowingSeason`, `paddockGrowthKgHa`, withering supply | `grazing.ts:133-196`, `housing-grazing.ts#pastureGrowthKgHa` |
| [05-feed-reserves.md](05-feed-reserves.md) | Cover days and drought-driven mortality | `livestock-reserves.ts`, `livestock-tick.ts` |
| [06-forage-disaster-aid.md](06-forage-disaster-aid.md) | `FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`, eligibility, payout | `disaster-aid.ts`, `tools/registry/disaster-aid.ts`, `logistics.ts` |
| [07-profit.md](07-profit.md) | Is drought survival rewarded or cosmetic over a year? | `runner/lifecycle-drivers-environmental.ts` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** The drought declaration is wired into the herd system
(`droughtActiveForState` = event or climate regime), pasture regrowth takes a
0.1 drought factor, the 1.5x per-head water need drains reserves in the nightly
tick, and disaster aid is a real filed-and-scheduled payout. But the
`severe_drought` catalog event is unwired, the aid event list omits the actual
`heat_dome` and `severe_drought`, `get_herd_status` reports regime-only
drought, the reserve-cover readout hides the 1.5x demand, the aid filing
requires documents the claim does not, and aid pays per acre without a measured
loss.

Counts: **0 High, 8 Medium, 3 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
