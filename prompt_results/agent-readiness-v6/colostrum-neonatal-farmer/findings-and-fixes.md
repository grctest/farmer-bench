# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were
source-verified. Runtime not re-probed.

---

## CN-D

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`
  (lines 431-495); handler call at
  `src/farmbench/tools/livestock/registry-livestock-followups.ts:874`.
- **Why:** feeding colostrum mutates only `herd.colostrum` (`reserveL`,
  `calvesFed`, `calvesMissed`, `lastFed*`). It posts no ledger entry and consumes
  no colostrum-replacer inventory lot, while `colostrumMortalityInputs`
  (`livestock-nutrition.ts:372`) does reduce neonatal mortality from that cover.
  The survival intervention is free, so its economics are not scored and an agent
  can always reduce mortality at zero cost.
- **Exact fix:** in the `give_colostrum` handler, require and consume a
  colostrum-replacer (or the dam's) inventory lot for `litresUsed` and post the
  matching expense/cost ledger entries before calling `giveColostrum`; or have
  `giveColostrum` return `litresUsed` and let the handler settle it (it already
  returns `litresUsed`).
- **Positive regression:** feeding 2 L with a replacer lot present → lot quantity
  drops by 2 L, cash/expense posts, fed calves rise.
- **Negative regression:** feeding with no replacer lot and no dam reserve →
  `INSUFFICIENT_INVENTORY`, no fed count, no ledger entry.

## Resolved (do not re-report)

- **CN-A:** `COLOSTRUM_WINDOW_DAYS = 2` (`livestock-nutrition.ts:38`) and
  `resetColostrumForYear` (390) are live.
- **CN-B:** `mineralStatus` is state-derived (186) and published by `herdStatus`
  (`foundation.ts:419`).
- **CN-C:** `assessCopperRisk` (645) and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`
  (98) are live.
- **CN-E:** dam-side dystocia risk is published (`foundation.ts:359`).
- **CN-F:** weaned-head accounting feeds sale/NAV.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 (CN-D) |
| Low | 0 |
