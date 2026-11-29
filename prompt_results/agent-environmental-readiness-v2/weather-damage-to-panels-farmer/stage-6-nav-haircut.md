# Stage 6 — NAV haircut (panel-damage farmer)

Verdict: **Works** — structure damage lowers NAV, with a carve-out for fire (`F-03`).

## What works

- **[S]** `scoring.ts#structureWriteDownCents:285-298` and the NAV fold at `:346` price a structure from its stamped full-condition basis; storm/flood damage writes that basis through `applyStructureConditionWrite` (`infrastructure-assets.ts:1043,1457`). `lat.md/enterprise-economics.md#Diversified enterprises` documents the NAV/liquidation treatment.
- **[S]** Observation publishes `stormDamagePct` and `cause` (`observe-views.ts:1311-1316`), so the haircut is explainable.

## What is broken / missing for an AI agent

- **[S]** Fire-damaged structures lack the stamped basis (`F-03`), so their NAV haircut falls back rather than reflecting true loss.
- **[S]** `F-04` means the size of the haircut is driven by private literals, not a published extreme band an agent can plan against.

## Fix

Canonicalise the fire write and publish extreme-specific structure-loss bands.

## Evidence

[S] `src/farmbench/engine/scoring.ts:285-298,346`, `src/farmbench/engine/infrastructure-assets.ts:1043,1457`, `src/farmbench/engine/observe-views.ts:1311-1316`.
