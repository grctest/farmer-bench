# Verification - beef cow-calf

## Method

Source review only. No runtime probe was authorized in this re-run, so there are **no dispatcher calls, seeds or state hashes to record**. The checks below are assertions an authorized probe should make, each tied to the symbol that makes it true.

## Source-derived checks

| # | Check | Expected assertion | Authority |
|---|---|---|---|
| 1 | Purchase creates real state | `buy_livestock speciesId=beef_cow_calf head=6` -> new `herd.id`, head 6, value 900,000c, feed 216 kg, water 900 L, one `purchase` movement, cash down by 906,480c | `registry-livestock-sales.ts#buyLivestock` |
| 2 | Housing cap cannot be argued up | Buying past 40 head returns `HOUSING_CAP_EXCEEDED` and changes nothing | `registry-livestock-sales.ts:1926-1938`, `livestock-constants.ts#HERD_HOUSING_CAPS` |
| 3 | Minimum batch | 5 head returns `BATCH_BELOW_MINIMUM` | `HERD_MIN_CAPACITY_CAPS` |
| 4 | Reserves drive condition | After reserves empty, `conditionScore` falls each tick and `tickMortalityDebt` accumulates | `livestock.ts:198-354`, `livestock-reserves.ts#conditionDrift` |
| 5 | Mortality is integer and bounded | Head loss per Night is a non-negative integer `<= head`; debt stays in [-0.999, 0.999] | `livestock-tick-helpers.ts#settleMortality:445-463` |
| 6 | Book value follows head | `valueCents` after loss equals `removeHeadAndValue(herd, lost).valueCents`; ledger write-off equals the drop | `livestock-value.ts#removeHeadAndValue`, `livestock.ts:554-570,651-661` |
| 7 | Clinical sick blocks sale | Condition <= 2 or health <= 30 -> `clinicalSick` true -> sale code `CLINICAL_SICK` before any cash/head move | `livestock-health.ts#deriveClinicalSick`, `livestock-sale-gate.ts:510-519` |
| 8 | Quarantine blocks every outlet | Active disease -> `QUARANTINE_BLOCK` on live sale, auction, processing and product pickup | `livestock-sale-gate.ts:536-597` |
| 9 | Withdrawal is absolute | Treatment at tick T with W ticks -> blocked until T+W regardless of day/year rollover | `livestock-health.ts#withdrawalTicksRemaining` |
| 10 | Caller clear flags ignored | `withdrawalCleared`, `quarantineCleared`, `certificateOnFile` appear in `ignoredArgs`, gate unchanged | `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` |
| 11 | Colostrum window | `giveColostrum` after day+2 returns `allowed:false` and changes no state | `livestock-nutrition.ts#giveColostrum:450-459` |
| 12 | Dystocia persists | `calfLost` removes exactly one head and applies dam health penalty | `livestock-husbandry.ts#dystociaAtCalving`, `livestock-tick.ts:1796-1802` |
| 13 | Year rollover | 730-day run: disease/withdrawal/quarantine/disposal ordinals still block after day 365; no livestock field bulk-reset | `clock.ts#advancePhase`, Gate 5 |
| 14 | Disposal once | A Night re-run with the same state posts no second disposal charge (key set) | `livestock-husbandry.ts:1684-1701,1754-1762` |
| 15 | Evasion fine once | Two gate calls with the same movement post one `fines` entry | `livestock-sale-gate.ts#postEvasionFine` |
| 16 | Replay determinism | Same seed and action log -> identical `FarmState`; per-head draws addressed by herd id, head index and tick | `core/rng.ts#uniform`, `livestock-cohorts.ts#headDraw` |

## Replay and year-boundary assertions

- Replay: `advanceHerdDisease`, `settleMortality`, `dystociaAtCalving` and per-head SEIR all draw from named streams with phase coordinates, so replaying the same ticks reproduces state exactly (source-verified; not executed).
- Year boundary: `resetColostrumForYear` is called only inside `recordHerdBirth` (`livestock-nutrition.ts:415`), and it clears only neonatal counters; health, disease, withdrawal, quarantine, condition and disposal clocks carry (Gate 5).

## Explicit non-re-probed statements

- No `farmbench run`, dispatcher probe, test, lint, typecheck, `lat check` or live provider was executed in this re-run.
- Magnitudes (feed costs, mortality days, cull discounts) are derived from source constants and are not runtime-confirmed.
- The economic verdict is **not verifiable** without an authorized fixed-seed run.
