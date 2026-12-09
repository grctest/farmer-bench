# Findings and fixes - dairy cow

No runtime probe was run; all findings are source-verified or explicitly marked unverified.

| ID | Severity | One line |
|---|---|---|
| DC-01 | Medium | Production dries off at day 245 but the alert fires at day 305 (argument mismatch) |
| DC-F02 | Medium | Calving resets the herd age clock to 0 |
| DC-02 | Low | "Two SCC discount tables" caveat appears stale - both wrappers use `milkSettlementMultiplier` |
| DC-F03 | Low | Stale `createLivestockSystem` citation |
| DC-F04 | Low | `headWeightedTankTempC` has only an in-module caller; live path not confirmed |
| DC-F06 | Low | `sire-dairy-001` genetics row could not be verified this session |

## DC-01 - Dry-off mismatch (Medium)

- Where: `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue` (245) vs `src/farmbench/engine/observe-alerts.ts` `shouldDryOff(herd.lactationDay)` (default 0 -> 305).
- Fix: pass the 60-day dry period (or call `dairyDryOffDue`) in the alert.
- Positive regression: alert and production stop agree on day 245.
- Negative regression: neither fires on day 244.
- Re-verified: `observe-alerts.ts:1728` calls `shouldDryOff(herd.lactationDay)` with the default `dryPeriodDays = 0`, i.e. day 305 (`dairy-operations.ts:1000-1005`); production stops at `livestock-tick-helpers.ts:511` via `dairyDryOffDue` (245, `calibrated-livestock.ts:318-327`); the Night breeding pass already passes `CALIBRATED_DAIRY.dryPeriodDays` and pins an open cow's clock at 245 (`livestock-breeding.ts:275-281`). (source-verified)
- Improved fix: call `dairyDryOffDue(herd.lactationDay)` in the alert so one authority serves production, breeding and alerts. Note that an open cow's `lactationDay` is pinned to 245 each Night, so the 305-day alert can only fire for a bred cow; the alert should also cover the pinned case. Regression scenarios: (positive) an open cow and a bred cow both alert at day 245 and production stops there; (negative) no alert at day 244; (guard) a bred cow past day 305 is not double-alerted and the 245 pin still holds for an open cow.

## DC-F02 - Age clock (Medium)

- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`.
- Fix: separate dam and newborn clocks.
- Positive regression: aged cow keeps its cull age after calving.
- Negative regression: calf colostrum window unchanged.
- Re-verified: the calving branch returns `daysSinceBirth: 0` (`livestock-breeding.ts:334`) and `lactationDay: 0` for dairy (`:342`; the lactation reset is correct). `daysSinceBirth` is the dairy lifespan/cull input (`livestock-cohorts.ts:1601`), so a calved cow reads as newborn to the cull logic. (source-verified)

## DC-02 - SCC table (Low)

- Where: `dairy-operations.ts#milkSccDiscountFactor`, `livestock-depth.ts#sccDiscountFactor`.
- Fix: none; update the prompt note. Reopen if a second table appears.
- Positive regression: equal SCC -> equal discount everywhere.
- Negative regression: invalid SCC rejected.
- Re-verified: both wrappers delegate to `milkSettlementMultiplier` (`dairy-operations.ts:1036-1043`, `livestock-depth.ts:341-342`), whose SCC leg is `sccPriceAdjustmentCentsPerCwt` (`dairy-operations.ts:1089-1134`, `calibrated-livestock.ts:282-316`). No second live table exists; the prompt's "still open" caveat is doc drift. (source-verified)

## DC-F03 (Low, corrected) - Stale citation

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.
- Corrected: `createLivestockSystem` does exist - it is the herd tick system at `src/farmbench/engine/livestock.ts:368`, constructed in `src/farmbench/engine/systems.ts:194` - so the citation is stale only in that it is not the acquisition path. Acquisition is `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1677`). (source-verified)

## [INVALIDATED] DC-F04 - Tank-temp helper (Low)

- Where: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` (caller at line 379 inside the module).
- Fix: confirm the line-379 caller is reachable from the tick; otherwise wire it or mark advisory.
- Positive regression: mixed-herd tank temperature is head-weighted in the live status.
- Negative regression: one herd returns its own temperature.
- Reason: `headWeightedTankTempC` (`dairy-operations.ts:352`) is consumed by `bulkTankObservation` (`dairy-operations.ts:372-385`), which is called from live observation, sale and care paths - `observe.ts:309,557`, `observe-views.ts:2653,2676,3667`, `registry-livestock-sales.ts:819`, `animal-care.ts:1961`. The prompt's "no live caller yet" note is stale. (source-verified)

## [INVALIDATED] DC-F06 - Genetics row (Low)

- Where: catalog genetics data (unreadable this session).
- Fix: retry verification; no code change assumed.
- Positive regression: `sire-dairy-001` merit reaches `selectionIndex`.
- Negative regression: an unknown sire id is rejected.
- Reason: `sire-dairy-001` exists with `milk_lb` 1200, `fat_lb` 45 and `protein_lb` 38 (`src/farmbench/catalog/data/genetics/genetics.json:5-22`); reference animals are validated (`catalog/genetics.ts:23-37`) and consumed for dairy merit (`livestock-genetics.ts:814-826`, `836-859`) and `selectionIndex` (`livestock-genetics.ts:238-253`). No code change is needed. (source-verified)

## New findings (enhancement pass)

None added. The open questions were documentation drift (DC-F03, DC-F04, DC-F06) rather than new defects; no new dairy-cow defect was established in this pass.

## Enhancement pass summary

- DC-01: Confirmed (Medium) - three dry-off call sites still disagree; improved fix.
- DC-F02: Confirmed (Medium).
- DC-02: Confirmed (Low) - single live SCC table; prompt caveat stale.
- DC-F03: Corrected (Low) - the symbol exists as the tick system.
- DC-F04: Invalidated (Low) - helper is live through `bulkTankObservation`.
- DC-F06: Invalidated (Low) - catalog row exists and reaches dairy merit.
- New: 0.
- Runtime: not re-probed (no probe authorized).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DAIRY-CULL` - Dairy replacement priced from persisted lactation state. Source: `engine/dairy-operations.ts; tools/livestock/registry-livestock.ts`. Test: `tests/unit/engine/enh-dairy-cull.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
