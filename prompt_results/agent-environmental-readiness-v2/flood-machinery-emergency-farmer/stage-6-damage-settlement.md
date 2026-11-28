# Stage 6 — Damage settlement

Question: is flood damage applied to equipment and cold stores and reflected in NAV?

## Design intent

`lat.md/enterprise-economics.md` prices asset condition into NAV.

## What works (source-verified)

- `applyFloodAssetExposure` (`infrastructure-assets.ts:1142-1244`) reduces machine and structure condition, uses `applyStructureConditionWrite` for canonical resale basis (`:1207`), stamps `cause: 'flood'` and `lastFloodDamageEventId`, and `scoring.ts#structureWriteDownCents` (`:285-347`) emits the NAV haircut.

## What is broken / missing for an AI agent

- Cold stores receive no distinct treatment (`coldStore` dead seam, F-02).
- The `floodProtectedThroughDay` stamp is written but ignored, so an asset protected for a window can still be damaged in that window (F-04).

## How to fix

Give cold stores a protection/damage factor and make `applyFloodAssetExposure` honour `floodProtectedThroughDay` before clearing flags.
