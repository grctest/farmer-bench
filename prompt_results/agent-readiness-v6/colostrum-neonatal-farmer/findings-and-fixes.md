# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were
source-verified. Runtime not re-probed.

---

## CN-D

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`
  (lines 431-499 at re-verification; the original range 431-495 was stale);
  handler call at
  `src/farmbench/tools/livestock/registry-livestock-followups.ts:874`.
- **Re-verified:** `giveColostrum` (`livestock-nutrition.ts:431-499`) still
  mutates only `herd.colostrum`; `colostrumFollowup`
  (`registry-livestock-followups.ts:867-921`) posts no ledger entry and consumes
  no inventory lot, while `colostrumMortalityInputs`
  (`livestock-nutrition.ts:372-387`) feeds `dailyMortality` via
  `livestock-tick-helpers.ts:305-309` and `livestock-tick.ts:1256-1265`
  (source-verified).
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
- **Improved fix:** the first half of the original fix targets something that does
  not exist: there is no colostrum-replacer product or lot anywhere in the
  catalog (`src/farmbench/catalog/products.ts`,
  `src/farmbench/catalog/data/products/feed.json` - no colostrum entry). The
  cheaper correct fix is to price the litres actually fed through the ledger
  (a per-litre colostrum value constant) and to stop banking colostrum for free
  at birth: `recordHerdBirth` callers `livestock-tick.ts:1823-1829` and
  `registry-livestock-husbandry.ts:1516-1529` add `litter *
  COLOSTRUM_LITRES_PER_CALF` with no cost. If a physical lot is wanted, add a
  `colostrum-replacer` product to the feed catalog first, then consume it. This
  fix does not collide with other reports; the shared symbols are
  `giveColostrum`, `recordHerdBirth` and `HerdColostrumState`.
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

## New findings (enhancement pass)

### NEW-01 (Low) - Repeated colostrum attempts inflate `calvesMissed`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`
  (`:458-485`), `#colostrumStatus` (`:351-370`), `#resetColostrumForYear`
  (`:390-404`); invariant `src/farmbench/engine/state/invariants-livestock.ts:90-95`.
- **Why:** every accepted call adds `missedCalves = calves - fedCalves` to the
  persisted counter (`livestock-nutrition.ts:474,481`). With an empty reserve and
  one newborn, retrying the call three times yields `calvesMissed = 3` for one
  calf, and the counter can exceed `newborns`. Nothing clamps it and nothing
  reads it back into mortality (only `calvesFed/newborns` is used at
  `livestock-nutrition.ts:381`); it is reset only at year rollover. The agent
  sees an impossible missed count in `get_herd_status`, and the state invariant
  only checks non-negativity, so the inflation persists.
- **Exact fix:** derive missed calves at read time as
  `max(0, newborns - calvesFed)` instead of accumulating per call, or only
  increment when the birth counters changed since the last attempt; clamp to
  `newborns` in `giveColostrum` and tighten the invariant.
- **Positive regression:** two failed feeds on one newborn leave
  `calvesMissed === 1`.
- **Negative regression:** after a second birth with no feeding,
  `calvesMissed` rises to the new newborn total, not by one per retry.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 (CN-D) |
| Low | 1 (NEW-01) |

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| CN-D | Confirmed (Medium); stale line range 431-495 corrected to 431-499; fix **Needs improvement** (no colostrum-replacer product exists - see Improved fix) |
| NEW-01 | New (Low); fix valid as written |
| CN-A, CN-B, CN-C, CN-E, CN-F | Confirmed resolved, not re-reported |

No cross-report fix collision was found: the shared symbols (`giveColostrum`,
`recordHerdBirth`, `HerdColostrumState`) are owned by this report's CN-D.
