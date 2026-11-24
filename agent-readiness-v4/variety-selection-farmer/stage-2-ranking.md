# Stage 2 — Ranking (v4)

**Still broken.** V-03: `get_variety_ranking` defaults `remainingGdd`/`frostRisk` to `NaN` (`tools/registry/observe.ts:1278-1279`) and `rankVarieties` rejects non-finite values (`engine/varieties.ts:106-115`), with no tool publishing those inputs. V-04: the tool still ranks only engine `VARIETIES` (`:1284`), while `rankCatalogVarieties` (`catalog/varieties.ts:224`) has no production caller, so what is purchasable is not what is rankable.

**Fix.** Derive ranking inputs from calendar/crop/forecast and route the tool through the catalog ranker; add a "purchasable = rankable" invariant test. Source-verified, runtime not re-probed.
