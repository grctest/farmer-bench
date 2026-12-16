# Findings and fixes

## FH-1 (prior F4 partial) — Medium — Hazard-lot notice not projected and incomplete
- **Owner:** `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice` (116-139, code `FEED_HAZARD_LOT`).
- **Evidence (source-verified):** the helper produces a `FEED_HAZARD_LOT` record, but no observation/tool path consumes it; the helper also does not flag damp, spoiled, wet-holding or copper-hazard lots.
- **Fix:** project it into observation alerts (with enabling tool `manage_livestock action=manage_feed_safety`), and derive it for every hazard class the assay covers (moisture, spoilage, wet holding, copper).
- **Positive regression:** a damp, copper-flagged lot appears as one `FEED_HAZARD_LOT` alert before feeding.
- **Negative regression:** a clean lot yields no alert.

## FH-2 (prior F4 partial) — Medium — Hazard-override args absent from the exported schema
- **Owner:** `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` for `manage_livestock` vs the reads in `src/farmbench/tools/livestock/registry-livestock.ts` (lines 650-660, 730).
- **Evidence (source-verified):** `allowHazard`, `allowIncompleteRation`, `rationPolicy` are read by the handler but do not appear in the fallback key table.
- **Fix:** add them to the exported schema (with booleans/enum types) or remove the handler reads.
- **Positive regression:** a native caller can send `allowHazard: true` and it validates.
- **Negative regression:** an unknown key is still rejected.

## FH-3 (prior F4 partial) — Medium — `mix_tmr` launders hazard and quarantine labels
- **Owner:** `src/farmbench/tools/registry/inputs.ts` `mix_tmr` (order 51.1).
- **Evidence (source-verified):** the mixer reads source lots and writes a TMR lot; hazard/feed-safety hold labels are not carried onto the mixed lot, so a held or hazardous ingredient becomes a clean-looking TMR.
- **Fix:** refuse mixing a held/hazardous lot (or propagate the worst hazard/hold and its expiry to the TMR lot), naming `manage_feed_safety` as the release path.
- **Positive regression:** mixing a held lot is refused.
- **Negative regression:** clean components mix normally.

## FH-4 (prior F4 partial) — Medium — Disposal ledger inversion and missing copper write-off
- **Owner:** `feedSafetyFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1609`) and `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (781).
- **Evidence (source-verified):** the disposal branch posts its entry with debit/credit on the wrong sides (inverting cash/inventory direction), and copper-poisoning deaths remove head without a matching livestock write-off entry, so NAV and cash can disagree with the ledger.
- **Fix:** post `losses`/`inventory` disposal with the correct directions (inventory credit, cash/losses debit as priced), and route copper deaths through `livestockValueEntries`/`applyMortalityWriteDown` exactly like Night mortality.
- **Positive regression:** disposing a lot leaves `ledger cash == finance.cashCents` and `assertStateInvariants` passes; copper deaths reduce livestock asset by the removed book value.
- **Negative regression:** a clean release posts nothing.

## Resolved / not reproduced (re-verified)
- F1: `FEED_HAZARD_REFUSED` returns hazard/assay/enabling tool with unchanged state.
- F2: `moldRisk` is max(assay, caller).
- F3: `feedSafetyAction` is in the provider key table and the tool description names `manage_feed_safety`.
