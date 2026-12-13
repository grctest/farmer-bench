# Findings and fixes - swine / pork farmer

Severity: Critical (core-loop blocker, corruption, crash, money mint), High
(advertised capability dead, materially misleading, exploitable, major
compliance gap), Medium (partial mechanic, hidden state, material friction),
Low (localized schema/document/helper drift).

No Critical or High finding was established in source. Counts:
**Medium 3, Low 3** (one of the Medium is an economic-arithmetic flag, not a
runtime result).

---

## SW-02 (Medium) - Two farrowing authorities diverge

**Evidence class:** source-verified.

`advanceHerdGestation` (Night) and the `parturition` tool both settle a term
pregnancy, but only the Night path is calibrated.

- Night: `src/farmbench/engine/livestock-breeding.ts:285-345` applies
  `gestationLossProbability` (`:366-382`), the fractional `litterAccumulator`
  with `REPRODUCTION_CURVES.sow.litterSize = 10`, and stamps
  `lastFarrowingYearIndex` / `lastFarrowingDay` (`:331-343`).
- Tool: `parturitionLivestock` at
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1459-1575`
  uses `Math.round(REPRODUCTION_CURVES[litterSpecies]?.litterSize ?? 1)`
  (`:1521-1526`), performs no loss roll and writes no farrowing stamp.
- The sow re-breed interval gate in `breedLivestock`
  (`registry-livestock-husbandry.ts:295-319`) reads those stamps, so after a
  manual farrowing only the 5-day voluntary wait
  (`REBREEDING_WAIT_DAYS.sow`, `src/farmbench/engine/dairy-operations.ts:1482-1489`)
  applies instead of the 160-day `targetCalvingIntervalDays`.

**Fix:** extract one `settleFarrowing(herd, clock, seed)` helper that applies
the loss draw, the accumulator and the stamps, and call it from both
`parturitionLivestock` and `advanceHerdGestation`. Keep the tool's `NOT_DUE`
guard.

**Positive regression:** after `parturition`, an immediate `breed` returns
`REBREEDING_TOO_SOON` with `daysSinceFarrowing < 160`; the litter size equals
the Night path's for the same seed. **Negative regression:** after 160 days
the breed succeeds; a lost pregnancy on Night still mints no head and stamps
no farrowing date.

---

## SW-03 (Medium) - `sowHead` is persisted but never consumed

**Evidence class:** source-verified.

`buyLivestock` writes `sowHead = min(MAX_SOW_HEAD, head)` for every swine
purchase (`registry-livestock-sales.ts:1981-1982`, `:2240-2243`) and
`assertLivestock` bounds it (`src/farmbench/engine/state/invariants-livestock.ts:365-368`),
but no production logic reads it (grep across `src/farmbench` returns only the
write, the state field and the invariant). Farrowing output is flat
`litterSize = 10` per herd event regardless of sow count, so the catalog's
"0-100 (0-8 sows)" band has no gameplay effect.

**Fix:** either consume `sowHead` in farrowing capacity/litter (e.g., cap
concurrent farrowings by live sows, or scale expected litter by sows) or
remove the field from `HerdState`, the purchase path, the catalog `units`
string and the invariant together.

**Positive regression:** a herd with `sowHead = 1` and one with `sowHead = 8`
produce different, documented farrowing capacity (if wired), or the field is
absent everywhere (if removed). **Negative regression:** `sowHead = 9` is
still rejected by `assertLivestock`.

---

## SW-04 (Medium, economic arithmetic) - Swine outlets pay less than the purchase price

**Evidence class:** source-derived arithmetic on provisional catalog anchors;
not a runtime result.

- Purchase: 30,000 c/head (`catalog/data/animals/animals.json:96-113`).
- Live cull: `defaultCullPriceCentsPerHead` = weight x 165 c/kg x condition
  factor; 100 kg default at condition 3 = 13,200 c, 140 kg = 18,480 c,
  220 kg mature cap = 29,040 c (`src/farmbench/engine/livestock-breeding.ts:116-167`).
- Carcass: live lb x 0.74 dressing x 75 c/lb x grade; 140 kg grade A =
  17,127 c, 220 kg = 26,913 c (`src/farmbench/tools/registry/markets.ts:1668-1672`).

Every default outlet is below the purchase price even at the mature cap, so a
buy-finish-sell hog loses money by construction unless the agent uses
farrow-to-finish (litters add head) or curing (`PROCESSING_LINES.curing`
pays 3,000 c/kg finished at 0.72 yield). The prices are explicitly provisional.

**Fix:** reconcile the provisional `pork` anchor, the swine
`purchase_price_cents_per_head`, and the carcass dressing basis in the catalog
(and publish the intended profitable path). Do not change the engine formula
alone.

**Positive regression:** a catalog consistency test asserts the intended
outlet/grow path can cover purchase + feed for a market-weight hog.
**Negative regression:** a low-weight, low-condition hog still grades down
(`swineCarcassGrade`) and pays less than a prime one.

---

## SW-05 (Low) - Weight-card rejection has no enabling tool

**Evidence class:** source-verified.

`manage_markets action=weight herdId=...` on an unweighed herd returns
`VALIDATION_ERROR { herdId, reason }` without an `enablingTool`
(`src/farmbench/tools/registry/market-rhythm.ts:245-256`), unlike the
weigh-gated carcass rejection which names
`manage_herd_work action:run_weigh_session` (`markets.ts:1607-1620`).

**Fix:** add `enablingTool: 'manage_herd_work action=run_weigh_session'` to
that rejection payload.

**Positive regression:** the rejection includes the enabling tool.
**Negative regression:** after a weigh session the same call returns a weight
class assessment.

---

## SW-06 (Low) - `MANAGE_LIVESTOCK_ACTIONS` has no consumer and drifts

**Evidence class:** source-verified.

`MANAGE_LIVESTOCK_ACTIONS` (`src/farmbench/tools/livestock/registry-livestock.ts:3558-3588`)
is exported but read nowhere in `src`, and it omits dispatched actions:
`castrate`, `tag_id` (`registry-livestock-husbandry.ts:1594-1595`), `wean`
(`registry-livestock-followups.ts:1596`), `calving` (`:1585`) and the
`give_colostrum` / `feed_colostrum` aliases (`:1590-1591`). The
`manage_livestock` description (`livestock.ts:97`) also never mentions
castrate/tag_id, so an agent must discover a real paid capability from source.

**Fix:** derive the published action list and description from the handler
tables (`LIVESTOCK_ACTION_HANDLERS`, `HUSBANDRY_ACTION_HANDLERS`,
`FOLLOWUP_ACTION_HANDLERS`, `DEPTH_ACTION_HANDLERS`) or delete the dead
constant and document the missing actions.

**Positive regression:** a test asserts every key of the handler tables appears
in the published enum/description. **Negative regression:** an unknown action
still returns `VALIDATION_ERROR` without mutation.

---

## SW-01 (Low, preserves F13-01) - `feedForGainKg` has no live caller

**Evidence class:** source-verified.

`feedForGainKg` is defined at
`src/farmbench/engine/calibrated-livestock.ts:154` and re-exported at
`src/farmbench/engine/livestock.ts:6`; no other file calls it. The live growth
path uses `feedConversionGainKg`
(`src/farmbench/engine/livestock-breeding.ts:173-192`) from
`advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:554-557`).

**Fix:** delete the helper and its re-export, or route the tick's FCR gain
through it so the calibrated authority is the one used.

**Positive regression:** if kept, a fed Night tick invokes it (spy test).
**Negative regression:** feed conversion still never yields more gain from
less feed (`feedConversionGainKg` monotonicity test).

---

## Verified strengths (no finding)

- Shared sale gate across live, auction, product and carcass outlets;
  caller price/grade/weight ignored (`markets.ts:1641-1707`,
  `registry-livestock.ts:2720-2790`).
- Persisted processor slot ledger refuses over-capacity before head removal
  (`livestock-processing.ts#withProcessorSlotBooking`).
- Four-component swine ration with all SKUs catalog-buyable
  (`livestock-ration.ts:85-89`).
- State-derived swine carcass grade with real grade discounts
  (`livestock-processing.ts:347-390`; `grade-discounts.ts:21-44`).
- Curing line accepts raw pork and prices finished goods from the engine
  register (`value-added-processing.ts:128-200`).
