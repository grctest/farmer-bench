# Gate 4 — Propagating

Verdict: **Not verifiable** (documented paths, no probe).

| Trace field | Value |
|---|---|
| Pen-to-pen disease | `neighbourIntroductionMultiplier` and `advanceHerdDisease` (`lat.md/livestock-systems.md:33,43`). **committed-artifact** |
| Shared water/workers | not verified. |
| Manure to fields/water | `penManureZoneSpread` (grazing.ts:642) → `crop-zone-commit.ts#applyPenManureZoneSpread` (:105). **source-verified** symbols; settlement **not verified**. |
| Neighbours | neighbour pressure documented; not re-read. |
| Sow → piglet | `assessColdWetNewborn` (:1273), `assessCreepZone` (:700) exist; caller chain **not verified**. |
| Year boundary | no reset observed in read code; not re-probed. |
| Evidence class | mixed as tabulated. |
