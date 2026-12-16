# Split health gate

Covers `lat.md/livestock.md#Apiary` (committed-artifact) against source (source-verified).

## Gate

`splitGate` (`src/farmbench/engine/apiary-gates.ts:87`) collects blockers:

- not queenright;
- population below 10,000;
- health below `SPLIT_MIN_HEALTH_PCT` (50, `:35`);
- honey withdrawal still active;
- syrup reserve below 5 kg;
- inside split recovery (`lastSplitTick` in the future);
- too late in the season for the recovery window.

It returns `{ ready, blockers }`, and the split handler `manageBeesSplit`
(`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:977`) calls it at `:1033`
and returns `VALIDATION_ERROR` with the blockers when not ready. A colony reserved for an
accepted pollination contract is also refused.

## Observed outcome

An unhealthy or withdrawn colony cannot be split through the tool, regardless of a caller
flag. The blockers are named, not just a boolean.
