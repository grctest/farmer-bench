# Findings and fixes — cow farmer (v6, source-only audit)

Severity key as in chicken findings. All regressions **proposed only**.

## COW-V6-01 — High — No fixed-seed dairy-only or beef-only economic evidence (historical COW-01, still open)

- **Evidence:** Only the mixed crop-and-layer reference exists, unprofitable seeds 1–3 (`docs/reference/scripted-year-baseline.json:14-44`). No dairy-only/beef-only driver or artifact found in `runner/` traces.
- **Fix:** Add deterministic cattle-only scenarios (dairy lactating-purchase path incl. parlor lease/purchase; feedlot finish path) to the scripted/lifecycle drivers with fixed seeds, publishing NAV/cash/receivables reconciliation; gate profitability flags on recomputed profit.
- **Positive:** dairy seed-7 run completes 365 d through collect→tank→sell with reconciled NAV (whatever sign results).
- **Negative:** feedlot run with feed withheld reaches terminal state without harness faults and never publishes false profitability.

## COW-V6-02 — High — MMP regime unreachable at cattle scale; synthetic-N enforcement disabled (historical COW-04, enforcement half still open)

- **Evidence:** `MMP_ANIMAL_UNIT_THRESHOLD=500` AU (`manure-management.ts:17`); cattle caps total ≈170 AU (dairy 40 + beef 40 + feedlot 60). Winter-spread bans apply only to liquid CFOs >500 AU (`manure-application.ts` per lat). `syntheticNmpThresholdEnforcementStatus()` returns `'disabled'` (`:453`); status disclosure exists (`:325`) — the resolved half. A cattle-only agent can never become MMP-applicable, pay the annual fee, or hit the winter ban.
- **Fix:** Either (a) adopt a reachable applicability threshold for this farm scale (with AU authority documented per species) and enable synthetic-N threshold enforcement behind the existing status field, or (b) explicitly scope MMP/winter-ban mechanics as out-of-persona in tool descriptions/status so agents don't plan around dead gates. Preferred: (a) with facility-capacity AU already implemented (`:38-54`) as the bridge.
- **Positive:** a 40-cow dairy + registered facility crossing the adopted threshold shows MMP-required status, fee posting at Night, and winter assessment applying.
- **Negative:** a 6-cow herd stays below threshold: no MMP fee, winter assessment advisory-only, status unchanged.

## COW-V6-03 — High — Parlor collect: default dead for >6 cows; subset workaround mints whole-herd milk

- **Evidence:** `collectLivestock` dairy branch (`registry-livestock.ts:1240-1304,1488-1531`): default `milkedCowIds` = all clean individuals; `requestedCows > stalls(6)` → `PARLOR_OVER_CAPACITY`; session accumulates per day → second batch `PARLOR_BUSY`. With ≤6 explicit `animalIds`, quantity minted is the full herd `productUnits` pool (not scoped — only per-cow stamps use the subset). Robotic milker (`assetForRule 'set_milking'`) bypasses stall limits entirely.
- **Fix:** Scope collected quantity to selected cows (per-cow `milkLbDay` share of the pool, as already computed at `:1819`) **or** auto-batch: collect in stall-sized sessions across phases with partial quantities and explicit remainders. Either way, update `get_livestock_guide` prerequisites to state the session rule. Keep robot path stall-free by design.
- **Positive:** 40-cow herd, parlor: collect with 6 ids mints only those cows' milk; remaining pool persists for next phase/day; ledger/NAV reconcile.
- **Negative:** collect with 7 ids in one session → `PARLOR_OVER_CAPACITY`, no lot minted, pool unchanged, cash unchanged.

## COW-V6-04 — Medium — Herd-level reproduction: +1 calf per gestation for the whole herd, whole-herd age reset, breed→wean >365 d

- **Evidence:** `advanceHerdGestation` (`livestock-breeding.ts:282-319`) adds litterSize (1) regardless of head, sets `daysSinceBirth:0` for the herd (spread last in tick, `livestock-tick.ts:1754`), affecting ration phase/gain for adults. Wean gate 180 d (`livestock-growth.ts:230`) + gestation 283 d = 463 d > horizon (source arithmetic). Timed AI (`advanced-reproduction.ts:227`) likewise sets one herd `bred` record.
- **Fix:** Model breeding per cohort at minimum: scale expected calves by breedable female count (head × open share × conception), and stop resetting the adult herd age clock (track newborn cohort age separately, as broiler batches already do). Until then, disclose herd-level abstraction in `breed` tool description and `get_herd_status` output.
- **Positive:** 40-cow herd bred once → calving adds a calf crop proportional to open females (seeded), adult `daysSinceBirth`/ration phase unchanged.
- **Negative:** breed with no open/ready females → `BREEDING_NOT_READY` with age/BCS reason, no state change.

## COW-V6-05 — Medium — Caller-staged purchase state at flat price; purchase `daysBred` is dead

- **Evidence:** `lactating/lactationDay` accepted (clamped 305) at flat 200,000¢/head (`dairy-operations.ts:304-318`, `registry-livestock-sales.ts:1866-1871,2108-2110`); `daysBred` accepted but `bred=false` hardcoded (`:1864`), producing only a `forecastOnly` scheduled row (`:2193-2216`) that never calves.
- **Fix:** Price dairy purchases by stage (open vs lactating-by-days-in-milk bands from catalog) or strip caller stage (catalog contract stage only, echoed in `ignoredArgs` like other purchase args); either remove `daysBred` from purchase or wire it into real `breeding{status:'bred',daysBred}`.
- **Positive:** buy lactating cow at day-60 stage → price/stage match catalog band; tick accrual starts at peak band.
- **Negative:** `lactationDay:999` or `daysBred:10000` → clamped/rejected with named reason, no peak-yield herd minted at open price.

## COW-V6-06 — Medium — Livestock-detail selection is ignored by run creation

- **Evidence:** `createRun` forwards `livestockDetail` (`facade.ts:154-156`); `resolveRunConfig` hardcodes `livestock:{detail:'individual'}` (`run-config.ts:242`) and never calls `resolveLivestockDetail` (`:134`, no run-creation caller found by grep). Documented `cohort|individual` choice is dead; only a full `runConfig` override via `mergeRunConfig` (`facade.ts:231-252`) can change it.
- **Fix:** In `resolveRunConfig`, set `livestock:{detail: resolveLivestockDetail(selection.livestockDetail)}`.
- **Positive:** `createRun({livestockDetail:'cohort'})` → `runConfig.livestock.detail==='cohort'` and tick uses cohort path (sentinel caps observable in status).
- **Negative:** invalid detail string → `RangeError` at creation, no partial run.

## COW-V6-07 — Low — Dead dairy bootstrap helper names a phantom tool

- **Evidence:** `dairyBootstrapPath` (`dairy-operations.ts:71-120`) has no live caller (grep: definition only) and step 5 publishes `tool:'collect_products'`, which is not a registered tool (grep: no entry; real tool is `manage_livestock action:collect`).
- **Fix:** Wire the helper into `get_livestock_guide` (`livestock.ts:26-78`) with corrected tool names, or delete it.
- **Positive:** guide returns bootstrap steps whose every `tool` resolves via `findTool`.
- **Negative:** guide with missing catalog rows still returns steps with null prices, no phantom names.
