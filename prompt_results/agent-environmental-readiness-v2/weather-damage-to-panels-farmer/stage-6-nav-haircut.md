# Stage 6 — NAV haircut

Question: does structure damage actually lower asset value and NAV, or is it cosmetic?

## Design intent

`lat.md/enterprise-economics.md` says structures enter NAV with resale basis and forced-liquidation haircuts; `lat.md/environmental-systems.md#Environmental readiness integration` says environmental quality is priced into NAV.

## What works (source-verified)

- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (`:751-866`) calls `applyStructureConditionWrite` (`machinery.ts:433-445`), which recomputes `resaleValueCents = full basis * condition/100` and stamps `fullResaleValueCents`; it sums `writeDownCents` from the resale drop (`:794-797`) and emits `STRUCTURE_STORM_DAMAGE` with the amount (`:847-859`).
- `src/farmbench/engine/scoring.ts#structureWriteDownCents` (`:285-298`) prices each structure using the full basis when present, falling back to `-(resale * (100-condition)/100)`. `environmentalQualityBreakdown` sums it into `structureConditionCents` (`:343-347`), which `computeNav` adds at par (`:503-519`).
- Flood path uses the same canonical write (`infrastructure-assets.ts:1207`), and machines use `withRecomputedResale` (`:897`).

## What is broken / missing for an AI agent

- The **fire** branch of `createEventSystem` (`events.ts:511-519`) bypasses `applyStructureConditionWrite` and does not recompute resale; NAV still haircuts through the condition fallback (`scoring.ts:296-297`), but the basis stamp is absent and later repairs price from the stale basis.
- `structureWriteDownCents` returns a **negative** number when `fullResaleValueCents` is missing (`scoring.ts:297`, `-Math.round(resale * (100-condition)/100)`), so a fire-damaged structure without a basis stamp contributes a write-down computed from a resale value that itself may already be reduced — a potential double count versus the basis-aware branch.

## How to fix

- Use `applyStructureConditionWrite` in the fire branch and add an invariant requiring `fullResaleValueCents` on any structure whose `condition < 100`.
