# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md`. Evidence class:
`source-verified`; no runtime probe was executed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money
mint) · **High** (advertised capability dead, materially misleading, economically
exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state,
material agent friction) · **Low** (localized schema/document/helper drift).

---

## Resolved (do not re-report as open)

### DC-01 — first dairy herd lactation claim (resolved)

`buyLivestock` (`registry-livestock.ts:3539`) strips caller `lactating` /
`lactationDay` when no dairy herd exists, echoes them in `ignoredArgs`, and
prices the replacement with `dairyReplacementValuation` from persisted state
(`dairy-operations.ts:287`). Verified in current source.

### DC-02 — replacement pressure "no live caller" (resolved; residual Low F4)

`replacementTargetForHerd` has live read callers: `get_herd_status`
(`foundation.ts:504`) and `get_genetics` (`registry-livestock-depth.ts:971`).
The residual is only that the value is advice, not a production driver — see
**DC-11** below (Low).

### Prior Medium F2 — deadstock rejection named depopulate (resolved)

`livestock-sale-gate.ts#livestockSaleEnablingTool` (`:130-152`) now maps
`DEADSTOCK_NOT_SALEABLE` → `husbandry_task action:dispose`, a catalogued action
(`registry-livestock-followups.ts:1372`). Only an individual-scope variant
remains (DC-08).

---

## Critical

No Critical findings in this pass.

## High

### DC-03 — `cull_livestock` ignores the state-derived cull class and out-pays `manage_livestock action=sell`

- **Evidence:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/animal-care.ts#cull_livestock`
  (`:997`, price block `:1070-1077`); contrast
  `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`
  (`:2625`) used by `sellLivestock` (`:2770`) and `send_to_processing`
  (`markets.ts:2202`).
- **What:** `cull_livestock` pays `defaultCullPriceCentsPerHead(species,
  avgWeightKg, conditionScore) × head × 0.97` and only reports `cullClass` as
  advisory. `manage_livestock action=sell` applies `cullPriceCurve` (dairy_cow
  0.60, open_cow 0.72, spent_hen 0.25, aged_sow 0.40, lame_ewe 0.55) plus
  procedure and welfare multipliers and a 2 % commission. For a state
  `dairy_cow` class the sell outlet nets ≈ 0.57× the listed value vs ≈ 0.97×
  via `cull_livestock` — roughly 70 % more (≈ 50,000 c/head at 600 kg × 233 c ×
  0.80). The observation `sales.culls` names `manage_livestock action:sell` as
  the enabling tool and publishes the discounted quote; an agent following
  "route culls to the best-paying outlet" will always use `cull_livestock` and
  the cull-class signal has no price effect.
- **Fix:** route `cull_livestock` price through `cullQuoteForHerd(state, herd,
  context, scope.animalIds)` (plus `welfarePremiumMultiplier` and
  `procedureAdjustedSaleCents`, matching `sellLivestock`), or document the
  engine cull value as a separate welfare floor and cap `cull_livestock` at the
  same class curve. One authority (`cullQuoteForHerd`) should price every
  live-head outlet.
- **Positive regression:** a `dairy_cow`-class 600 kg condition-3 cow returns
  the same per-head class quote on `cull_livestock` and `manage_livestock
  action=sell` (allow for commission/transport differences), and the quoted
  observation value equals the `cull_livestock` result.
- **Negative regression:** a `prime` dairy cow still returns the full listed
  value on both outlets; a caller-supplied `priceCentsPerHead` remains ignored
  and echoed; a `caller cullClass: 'prime'` on a `dairy_cow` herd cannot raise
  the price.

## Medium

### DC-04 — `auction` and `processor_delivery` actions are not advertised on `manage_livestock`

- **Evidence:** `source-verified`.
- **Where:** provider-visible description `src/farmbench/tools/livestock/livestock.ts:136`;
  exported enum `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`
  (`:3660`, no callers); handlers `registry-livestock-depth.ts:270` (auction)
  and `:513` (processor_delivery).
- **What:** the description lists `sell`, `depopulate`, `movement`, `feed`, …
  but omits `auction` and `processor_delivery`; the exported action enum is
  also missing both. `validateToolArgs` accepts any `action` string, so a
  caller that guesses succeeds, but an agent reading the published surface
  cannot discover the two outlets.
- **Fix:** append `auction` and `processor_delivery` to the tool description
  and to `MANAGE_LIVESTOCK_ACTIONS` (and have the description derive from the
  enum rather than a hand-written string).
- **Positive regression:** `availableToolsForState` / `exportToolSchemas` for
  `manage_livestock` mention `auction` and `processor_delivery`; a call with
  either action reaches its handler.
- **Negative regression:** an unknown action (e.g. `bogus`) still returns a
  `VALIDATION_ERROR`/`UNKNOWN_ACTION` naming the valid set; no existing action
  loses its schema.

### DC-05 — arrival standstill is herd-wide after a top-up purchase

- **Evidence:** `source-verified`.
- **Where:** `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`
  (`:1420`) called from `livestock-sale-gate.ts#livestockSaleGate` (`:553`);
  purchase movement appended in `registry-livestock-sales.ts:2314-2322` and
  `:2380-2390`.
- **What:** `arrivalStandstill` uses the latest `purchase` movement on the
  whole herd with no animal scoping. Buying one replacement into a running
  herd blocks **every** sale outlet for the entire herd for six days, including
  old cows never part of the purchase. Only a generic `STANDSTILL_BLOCK` with
  `daysRemaining` is returned.
- **Fix:** record `animalIds` on the purchase movement for existing-herd
  top-ups and evaluate `arrivalStandstill` per selected animal (all herd head
  for a brand-new herd). Alternatively, document that the standstill is a pen
  quarantine in the description of `buy_livestock` and `get_herd_status`.
- **Positive regression:** after buying 5 head into a 100-head herd with
  individual ids, `manage_livestock action=sell` for an old, non-purchased cow
  succeeds the next phase; selling a just-purchased head is blocked with
  `STANDSTILL_BLOCK` until day +6.
- **Negative regression:** a brand-new herd purchase still blocks the whole
  herd for 6 days; a herd with no purchase row remains exempt.

### DC-06 — `cull_livestock` has no pre-trade quote

- **Evidence:** `source-verified`.
- **Where:** `animal-care.ts#cull_livestock` (price returned only after head
  removal); observation `observe-views.ts:2298-2325` only publishes the
  class-curve sell quote with `enablingTool: 'manage_livestock action:sell'`.
- **What:** an agent cannot preview the `cull_livestock` payout; the published
  `readQuoteCentsPerHead` is for a different outlet and excludes commission,
  transport, procedure and welfare adjustments. After DC-03 both outlets should
  share a quote; until then the quote misleads.
- **Fix:** add the `cull_livestock` per-head payout to `sales.culls` (or
  publish the shared `cullQuoteForHerd` value and state parity in the note),
  and consider a read-only `quote_cull` path.
- **Positive regression:** `get_observation.sales.culls[]` for a `dairy_cow`
  herd includes a cull payout number that equals the subsequent
  `cull_livestock` payout for the same head/condition.
- **Negative regression:** the quote is recomputed from persisted state; a
  caller price arg on `cull_livestock` still cannot move it.

## Low

### DC-07 — `cull_livestock` schema omits handler-supported animal scope

- **Evidence:** `source-verified`.
- **Where:** `input-schema-fallbacks.json` `tools.cull_livestock` (no
  `animalIds`, `animal_ids`, `cohortId`, `tag`); handler
  `animal-care.ts:1041` calls `parseAnimalScope(input, herd)`
  (`livestock-cohorts.ts:839`) and filters removal by `scope.animalIds`.
- **What:** targeted cull of a specific cow (e.g. the worst-SCC cow at
  individual detail) is supported by the handler but not in the exported
  schema/description. Dispatch validation is permissive enough that a guessing
  caller can pass it.
- **Fix:** add `animalIds` / `animal_ids` / `cohortId` / `tag` to the
  `cull_livestock` entry in `input-schema-fallbacks.json` and derive its
  provider schema from the same scope keys as `manage_livestock action=sell`.
- **Positive regression:** `exportToolSchemas().find(t => t.name ===
  'cull_livestock')` declares `animalIds`; a call with two ids removes exactly
  those two animals.
- **Negative regression:** an unknown/duplicate id returns `ANIMAL_NOT_FOUND`
  / `VALIDATION_ERROR` with no state change.

### DC-08 — individual-scope deadstock rejection has no enabling tool

- **Evidence:** `source-verified`.
- **Where:** `livestock-cohorts.ts#parseAnimalScope` (`:919-923`) returns
  `{ error: { code: 'DEADSTOCK_NOT_SALEABLE', detail: { dead } } }` with no
  `enablingTool`; `sellLivestock` (`registry-livestock.ts:2895-2918`) returns a
  deadstock rejection without `enablingTool`. The herd-level gate
  (`livestock-sale-gate.ts:750`) already names `husbandry_task action:dispose`.
- **Fix:** include `enablingTool: livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE')`
  in the individual-scope rejection payloads (and reuse the same charge from
  the gate).
- **Positive regression:** a scoped sale of a dead animal returns
  `enablingTool: 'husbandry_task action:dispose'` and no cash/inventory change.
- **Negative regression:** the same call still fails closed and does not create
  a receivable or phantom revenue.

### DC-09 — dairy premium prices the first dairy herd, not the receiving herd

- **Evidence:** `source-verified`.
- **Where:** `buyLivestock` (`registry-livestock.ts:3558`) does
  `state.livestock.find(h => h.speciesId === 'dairy_cow')`; the sales handler
  joins `state.livestock.findIndex(h => h.speciesId === 'dairy_cow')`.
- **What:** in a single-dairy-herd farm the two are the same row. If a stale
  zero-head/dead first dairy row sits before the live row, the premium prices
  the wrong herd's lactation state.
- **Fix:** resolve `targetHerd` by the same species/herd row the purchase will
  join (use the live row with head > 0, or the explicit `replacesHerdId`), and
  pass it into `buyLivestockFromSales` rather than re-finding it.
- **Positive regression:** with a head-0 first dairy row and a live second dairy
  row, the premium uses the live row's `lactationDay`/SCC.
- **Negative regression:** first-purchase (no dairy herd) still yields premium 0
  and an open heifer; caller `lactating`/`lactationDay` remains stripped.

### DC-10 — daily milk yield is not published in the orientation read path

- **Evidence:** `source-verified`.
- **Where:** `get_herd_status` (`foundation.ts:~480-760`) and
  `get_dairy_status` (`animal-care.ts:2349`) expose `lactationDay`, SCC,
  mastitis and components, but no per-day milk kg; the Wood calculation lives
  in `dairy-operations.ts#dailyMilkKg` and is only called in
  `dryOffEconomics`/`dairyReplacementValuation`.
- **What:** an agent cannot read the current production figure to judge the
  turnover decision; it must infer it from `lactationDay`/SCC or the milk
  inventory lot.
- **Fix:** add `milkKgPerDay` to `get_dairy_status` / `get_herd_status` from
  `dailyMilkKg({daysInMilk, peakYieldKg: calibratedPeakYieldKg(), scc,
  mastitis})`.
- **Positive regression:** `get_dairy_status` returns `milkKgPerDay` > 0 at
  day 60 and 0 at day 0/305.
- **Negative regression:** a caller cannot supply SCC/mastitis to move it; the
  read is a pure projection of persisted state.

### DC-11 — replacement pressure is advisory only (DC-02 residual)

- **Evidence:** `source-verified`.
- **Where:** callers of `replacementTargetForHerd` are the two read tools
  (`foundation.ts:504`, `registry-livestock-depth.ts:971`); no cull schedule,
  buy flow, work order or Night pass consumes it. `replacementPressureView`
  (`livestock-genetics.ts:653`) is likewise read-only.
- **What:** `replacementDue` is `replacementTargetHead > 0`, true for any
  non-empty herd. The turnover cadence is left entirely to the agent.
- **Fix (optional, Low):** document `replacement*` as advisory in the tool
  descriptions, or surface a `replacementDue` threshold derived from actual
  age/SCC class rather than `target > 0`.
- **Positive regression:** the read description states the value is advice.
- **Negative regression:** no behaviour of the cull/buy tools changes.

---

## Finding-to-stage map

| Finding | Stage |
|---|---|
| DC-03 | 2, 5, 7 |
| DC-04 | 5 |
| DC-05 | 4 |
| DC-06 | 2, 5 |
| DC-07 | 5 |
| DC-08 | 4 |
| DC-09 | 3 |
| DC-10 | 1 |
| DC-11 | 6 |


---

## Implementation status

Re-verified and remediated on 2026-12-31 against the current source tree. Every
in-scope finding is implemented; the regression suite
`tests/unit/agent-readiness-v6-dairy-cull-replacement-farmer.test.ts` passes
15/15.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| DC-03 | High | Implemented and verified | Added `src/farmbench/engine/livestock-cull-quote.ts#cullQuoteForHerdState`; `registry-livestock.ts#cullQuoteForHerd` delegates; `animal-care.ts#cull_livestock` prices through the shared quote, applies welfare, and only honours caller `cullClass`/`monthsLate` that worsen the quote | `agent-readiness-v6-dairy-cull-replacement-farmer.test.ts` DC-03 cases (parity with quote, prime-cow full value, caller prime/price rejected) |
| DC-04 | Medium | Implemented and verified (already present in current tree) | `metadata/livestock.ts` description derives from `ALL_MANAGE_LIVESTOCK_ACTIONS`; `MANAGE_LIVESTOCK_ACTIONS` contains `auction` and `processor_delivery` | Same test file DC-04 schema-description case; existing `registry-livestock-depth.ts` handlers unchanged |
| DC-05 | Medium | Implemented and verified | `livestock-husbandry.ts#arrivalStandstill` accepts selected `animalIds` and ignores purchases that did not include them; `livestock-sale-gate.ts` passes `animalIds`; `registry-livestock-sales.ts` records `animalIds` and individual records on top-up purchases | Same test file DC-05 cases (old cow exempt, new arrival blocked, whole-herd purchase still blocks, movement carries the new ids); `tests/unit/w2-sale-gates.test.ts` passes |
| DC-06 | Low | Implemented and verified | `observe-views.ts` builds `sales.culls` from `cullQuoteForHerdState` and publishes `cullLivestockPayoutCentsPerHead`; `observe.ts#SalesCullObservation` declares it | Same test file DC-06 case: observation payout equals the subsequent `cull_livestock` payout |
| DC-07 | Low | Implemented and verified | `input-schema-fallbacks.ts` `CROSSFIX_HANDLER_ARG_KEYS.cull_livestock` advertises `animalIds`, `cohortId`, `tag`, `scope`, `cullClass`, `monthsLate` | Same test file DC-07 schema case and scoped-cull cases |
| DC-08 | Low | Implemented and verified | `animal-care.ts#cull_livestock` and `registry-livestock.ts#sellLivestock` return `enablingTool: livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE')` (`husbandry_task action:dispose`) on scoped deadstock | Same test file DC-08 case (both tools, no state change) |
| DC-09 | Low | Implemented and verified | `registry-livestock-sales.ts#purchaseTargetHerd` resolves the explicit `replacesHerdId`, then the live same-species herd, then the first same-species row; `buyLivestock` facade and `buyLivestockFromSales` share it | Same test file DC-09 case (stale zero-head first row, live second row priced and topped up) |
| DC-10 | Low | Implemented and verified | `foundation.ts#get_herd_status` and `animal-care.ts#dairyStatusData` publish `milkKgPerDay` from the calibrated Wood curve; `woodLactationYieldLbPerDay` now returns 0 at day 305 as well as day 0 | Same test file DC-10 cases (day 60 > 0, day 0/305 = 0, `get_herd_status` projection) |
| DC-11 | Low | Implemented and verified | `get_herd_status` and `get_genetics` descriptions mark `replacement*` values as advisory | Same tool description check in DC-11 scope (schema text) |

Intentional behavior changes:

- `cull_livestock` now applies the state cull-class curve instead of paying the
  undiscounted engine cull value; a caller can still only worsen the class via
  `cullClass` and cannot pass a price.
- `arrivalStandstill` is per-animal for recorded top-ups; a purchase movement
  with no `animalIds` (new herd or legacy row) still blocks every head.
- Wood daily yield returns 0 at day 305 (end of the 305-day lactation), matching
  the DC-10 positive-regression contract.
- `woodLactationYieldLbPerDay` boundary change makes `milkKgPerDay` 0 on day 305;
  golden/reference artifacts that capture day-305 milk may need regeneration
  (not regenerated in this pass per instructions).

Resolved prior items re-verified: DC-01, DC-02, prior Medium F2 remain resolved.
