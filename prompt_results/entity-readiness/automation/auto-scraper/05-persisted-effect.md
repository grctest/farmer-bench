# 5. Effect on persisted state

## Scope

`applyAutomationEffect` → `autoScraping`: does one executed Night actually
change real herd and storage state (the 0.6× housing-manure residue), or does it
only publish a notice?

## Source trace

- **Dispatch:** `applyAutomationEffect` (`automation-effects.ts:999`) switches on
  `kind` and returns `autoScraping(state, linkedId)` for `auto_scraper`. The
  published effect class is `AUTOMATION_ASSET_EFFECTS.auto_scraper =
  'night_effect'` (`automation-assets.ts`), not `notice_only`.
- **Target selection:** `autoScraping` (`automation-effects.ts:415`) calls
  `scopedHerds(state, linkedId, herd => (herd.manureKg ?? 0) > 0)`. An unlinked
  scraper covers all herds; a linked scraper covers only its linked herd.
- **No-storage/no-headroom path:** if `manureStorageFor(state)` is absent, has
  no facilities, or has zero headroom, returns the input state unchanged plus
  `AUTOMATION_NO_MANURE_STORAGE` (enabling tool `manage_manure`). The Night
  caller treats this code as a no-op, so a blocked scraper does not wear.
- **Real mutation:** for each target herd (last herd gets the rounding
  remainder), `removeManureFromPool(next, take, herd.id)` reduces
  `herd.manureKg`; the scraped kg are credited to facility `levelKg` in order
  and then added to `manureStorage.massLedger.filledKg`. The constant
  `AUTO_SCRAPER_CLEARED_SHARE = 0.4` (`automation-effects.ts:407`) means the
  housing pool retains `0.6 × previous` (the brief's 0.6 multiply) and the
  scraped 40% lands in storage, capped by facility headroom. `removeManureFromPool`
  also lowers `extendedSystems.manureStorageLastHerdKg` by the removed amount
  so the following storage Night does not count the same pool delta twice.
- **Note:** emits `AUTOMATION_SCRAPING_DONE` with the credited kg and
  `enablingTool: manage_manure`.
- **Invariants:** `assertManureStorageMassConservation`
  (`src/farmbench/engine/state/manure-invariants.ts:322`) requires
  `filledKg − appliedKg − hauledKg − windrowFeedKg − clampLossKg` to equal the
  sum of facility levels within 1 kg; `assertManureStorageState` validates
  facility bounds, unique ids and the last-herd snapshot.
- **Committed-artifact cross-check:** `tests/unit/engine/automation-effects-model.test.ts`
  (100 kg herd / 1,000 kg pit) asserts herd 60, storage 40, mass ledger 40 and
  the conservation invariant; `tests/unit/engine/effect-completeness.test.ts`
  asserts the scraper lowers `herd.manureKg`. These tests were read, not run.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `auto_scraper` is declared a real Night effect | source-verified | `automation-assets.ts#AUTOMATION_ASSET_EFFECTS` |
| Night caller dispatches to `applyAutomationEffect` | source-verified | `automation.ts#executeAutomationAsset` |
| Scraper clears 40% of the housing pool (retaining 0.6×) | source-verified | `automation-effects.ts#autoScraping`, `AUTO_SCRAPER_CLEARED_SHARE` |
| Herd mass falls and storage mass rises by the same kg | source-verified | `removeManureFromPool`; storage credit loop |
| Storage mass ledger and conservation invariant hold | source-verified | `manure-storage.ts#removeManureFromPool`; `manure-invariants.ts#assertManureStorageMassConservation` |
| No storage headroom is a documented no-op naming `manage_manure` | source-verified | `autoScraping` no-storage branch |
| Committed unit tests assert the 60/40 split | committed-artifact | `automation-effects-model.test.ts`; `effect-completeness.test.ts` |

## Judgement

**Pass.** The effect mutates real persisted herd and storage state, is
mass-balanced within the storage ledger, and is honestly a no-op with an
enabling tool when storage headroom is absent. No runtime probe was run.

## Validation status

- Evidence class: `source-verified` (with `committed-artifact` test cross-check)
- Runtime probe: not performed
- Stage verdict: functional
