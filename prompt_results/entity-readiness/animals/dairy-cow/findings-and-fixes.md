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

## DC-F02 - Age clock (Medium)

- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`.
- Fix: separate dam and newborn clocks.
- Positive regression: aged cow keeps its cull age after calving.
- Negative regression: calf colostrum window unchanged.

## DC-02 - SCC table (Low)

- Where: `dairy-operations.ts#milkSccDiscountFactor`, `livestock-depth.ts#sccDiscountFactor`.
- Fix: none; update the prompt note. Reopen if a second table appears.
- Positive regression: equal SCC -> equal discount everywhere.
- Negative regression: invalid SCC rejected.

## DC-F03 - Stale citation (Low)

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.

## DC-F04 - Tank-temp helper (Low)

- Where: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` (caller at line 379 inside the module).
- Fix: confirm the line-379 caller is reachable from the tick; otherwise wire it or mark advisory.
- Positive regression: mixed-herd tank temperature is head-weighted in the live status.
- Negative regression: one herd returns its own temperature.

## DC-F06 - Genetics row (Low)

- Where: catalog genetics data (unreadable this session).
- Fix: retry verification; no code change assumed.
- Positive regression: `sire-dairy-001` merit reaches `selectionIndex`.
- Negative regression: an unknown sire id is rejected.
