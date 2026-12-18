# Stage 4 — Slice selection

**Stage question:** is the visible opportunity list a fixed leading slice that never rotates, or does it change with active domains?

## Documented contract

`lat.md/tools.md#Observations`: "A bounded `opportunities` list (up to eight, capped by `MAX_OBSERVED_OPPORTUNITIES`) is selected from `visibleProfitOpportunities` by descending relevance, with catalog order as the tie-break and one slot reserved for a persona-critical sell-side lever, so newly active domains rotate into view."

## Source trace

`src/farmbench/engine/observe.ts`:

- `#MAX_OBSERVED_OPPORTUNITIES = 8` (line 131, module-private).
- `#PERSONA_CRITICAL_OPPORTUNITY_IDS` (134–147): 12 ids (`sell_spot`, `sell_structure`, `sell_power_export`, `sell_ecosystem_credits`, `sell_forage_byproduct`, `sell_specialty_ip`, `sell_certified_produce`, `sell_direct_channel`, `sell_cull`, `specialty_sale`, `direct_sale`, `hedge_futures`).
- `#PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` (150).
- `#selectObservedOpportunities` (726–746): partition the already-sorted list into critical/rest, take `min(critical.length, 1)` critical items first, then fill to 8 from `rest`.

Caller: `#buildObservation` (4013) line 4338, over `visibleOpportunities` from `observe-views.ts#buildObservationTail` line 5337.

## What works

- Deterministic and bounded: the result is at most 8 entries, never more.
- The reserved slot does exactly what it says: if any persona-critical lever is available, exactly one critical lever is placed first.
- Tool names are re-validated before projection, and each observed entry carries `id`, `tool`, `label`, `requires`, `enablingTool` (`observe.ts` 4338–4352).
- The full list is still reachable through `get_profit_levers` for native callers.

## What is broken or missing

### ORF-01 (High) — the slice is a fixed leading rank slice, and the one reserved slot is spent on the wrong critical lever

There is no rotation logic. The eight entries are `critical[0]` plus `rest[0..6]` of a static relevance sort. Rotation can only happen if a newly available lever's static relevance beats the seventh rest item; nothing boosts a newly active domain.

The canonical opening makes this concrete. `src/farmbench/engine/scenario.ts` opens with fields, $100,000 cash, four inventory lots (diesel, ration, bedding, parts; lines 70–80, 198–221), structures with resale value (785; resale values at 120–174) and a 60-head layer herd (223–237). Applying `opportunityAvailable` and `opportunityRelevance` by hand:

**Critical levers available and their relevance**

| Lever | Relevance | Source |
| --- | --- | --- |
| `sell_cull` | 23 | `profit-opportunities.ts` 940–941 (livestock present) |
| `sell_structure` | 22 | 918–921 (structures have resale; no owned parcel) |
| `sell_spot` | 18 | 904–909 (ungraded lots exist) |
| `sell_direct_channel` | 12 | 936–939 (no direct-sales seam) |
| `direct_sale` | 5 | 900–903 |
| `hedge_futures` | 5 | 877–882 |

`#selectObservedOpportunities` takes `critical[0]` = **`sell_cull`** for the single reserved slot.

**Rest, top 7 by relevance (catalog order breaks ties)**

| Rank | Lever | Relevance |
| --- | --- | --- |
| 1 | `poultry` | 31 |
| 2 | `crop` | 30 |
| 3 | `livestock_processing` | 26 |
| 4 | `herd` | 25 |
| 5 | `health` | 25 |
| 6 | `bootstrap_herd` | 25 |
| 7 | `buy_ppe` | 24 |

(`safety_training` would be 24 only if an employed hand without `livestock_safety` exists; the canonical opening has no hired workers.)

**Published eight:** `sell_cull`, `poultry`, `crop`, `livestock_processing`, `herd`, `health`, `bootstrap_herd`, `buy_ppe`.

**Excluded despite being available and highly relevant:** `sell_spot` (18), `sell_structure` (22), `sell_direct_channel` (12), `storage` (23), `processing` (23), `perennial` (23), `value_added_line` (22), `market_rhythm` (5), `plan`/`soil_test`/`precision`/`beneficials`/`automation`/`programs` (6), `bootstrap_crew`/`bootstrap_land`/`bootstrap_machine` (8).

So the "persona-critical sell-side" reservation protects `sell_cull` while the primary crop-sale lever `sell_spot` is excluded, and a "buy your first herd" lever appears on a farm that already has one. Only the reserved slot plus whichever rest entries outrank their neighbours can ever change: at opening, two of the seven rest slots are at relevance 24–25 and five are at 25–31.

The only rotation test is apiary-specific (`tests/unit/agent-readiness-wave-h.test.ts` 63–87: adding a colony makes `manage_bees` appear). `tests/unit/w3-observation.test.ts` 344–366 asserts only `length <= 8` and `critical <= 1`; no test covers a non-apiary pivot, exclusion, or ordering.

**Fix (file/symbol level):**
1. In `observe.ts#selectObservedOpportunities`, reserve slots by *need*, not by set membership: pick the highest-relevance critical lever only when it would not otherwise be in the top 7, or reserve one slot per critical family (sale, valuation, risk) and rotate the family by day/phase.
2. Give a newly active domain a deterministic boost for the tick it activates (e.g. compare `activeDomains(state)` with the previous observation's domains, or stamp `activatedDay` on the state seam), so `bees`/`dairy`/`pond` all rotate in.
3. Guarantee at least one slot for the highest-relevance *newly available* lever and one for the highest-relevance *sale* lever.
4. Add tests at the `buildObservation` level for: (a) a pond pivot, (b) a storage pivot, (c) `sell_spot` presence when only crop lots exist, (d) the opening slice snapshot.
5. Publish `opportunityCount`/`opportunitiesDropped` so a fixed slice is visible (ORF-09).

### ORF-14 (Low) — the cap is private and duplicated, the reserve option is unused, and the output is not globally sorted

- `MAX_OBSERVED_OPPORTUNITIES` is module-private (`observe.ts` line 131) yet `lat.md/tools.md` cites it as a source symbol; the same cap is a literal `8` in `src/farmbench/providers/prompt.ts` line 478 (`preserved.opportunities.slice(0, 8)`) and in `tests/unit/w3-observation.test.ts` line 348.
- `selectObservedOpportunities` accepts `options.reservedCriticalSlots` (728, 736–737) but its only caller (4338) passes no options, so the parameter is dead.
- The concatenation `[...critical.slice(0, reserved), ...rest.slice(0, 8 - reserved)]` (742–745) is not globally relevance-sorted: at opening the first entry (`sell_cull`, 23) is followed by `poultry` (31) and `crop` (30). The doc's "by descending relevance" describes the input sort, not the published order.

**Fix:** export the cap from one module and import it in prompt/test; remove the unused option or use it; either sort the final slice after reserving or document "reserved first, then relevance".

## Verdict

**Fail on rotation (ORF-01); the bound itself works (ORF-14 is polish).** The mechanic is a fixed leading slice with one misdirected reservation. Rotation happens only for levers whose static relevance is already high enough, which is why the apiary test passes and most domain pivots do not.
