# Findings and fixes — collateral lien sale guard and covenant remedies

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/harness probe that produced the observed result. All probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: pledged equipment can be sold; `sell_machine` never calls the lien guard

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#sell_machine:441-535` — resolves `machineId`, checks only `boundMachineIds(state.workOrders)`, then posts cash/equipment/gain/loss entries and removes the machine (`:524-533`). No `lienSaleGuard` import or call.

**Live-caller chain:** `src/farmbench/engine/lender.ts#lienSaleGuard:485-493` is imported only by `tools/registry/markets.ts#sell_spot:173`, `#sell_product:1106`, and `tools/registry/market-channels.ts#sell_direct:220`. `machinery.ts` is not among importers. The guard's own doc comment at `lender.ts:480-482` promises "grain/equipment/livestock sell tools", so equipment is explicitly in scope.

**`--seed 1` probe:** `pledge_collateral {collateralId:'utility_tractor_75'}` → `isCollateralPledged = true`; `sell_machine {machineId:'utility_tractor_75'}` → `ok:true`, `code:'OK'`, `proceedsCents:316958`, and `machineGone:true`. Control on the same seed: `pledge_collateral {collateralId:'L-001'}` → `sell_spot` returns `SALE_REQUIRES_LIEN_RELEASE`.

**Impact:** "pledged assets cannot be sold" is false for every machine. The agent can pledge a tractor for credit, sell it the same phase, keep the cash, and leave the pledge marker pointing at an asset that no longer exists.

**Fix:** import `lienSaleGuard` into `machinery.ts`; immediately after the machine lookup (`:450-455`) call `lienSaleGuard(state.programsState?.applications ?? [], machineId)` and, when `!allowed`, return `{state, code:'SALE_REQUIRES_LIEN_RELEASE', data:{machineId, reason: lien.reason}}`. Apply the same check to `settle_machine_auction` and `relist_machine_auction`. Add a regression test asserting the pledge → sell → release sequence for a machine id.

---

## F2 — High: seven more sale paths bypass the lien guard, including land and elevator grain

**File/symbol pairs (all without a `lienSaleGuard` import):** `src/farmbench/tools/registry/leases.ts#sell_land:300-394` (posts cash, credits land, removes parcel); `src/farmbench/tools/registry/logistics.ts#settle_elevator:555+` (settles a hauled grain lot to cash); `src/farmbench/tools/registry/markets.ts#sell_forage:945`; `src/farmbench/tools/registry/manure.ts#sell_bulk_lot:634`; `src/farmbench/tools/registry/crop-animal-expansion.ts#sell_fish:496`; `src/farmbench/tools/registry/perennial-blocks.ts#sell_perennial_fruit:175`.

**Live-caller chain:** repository-wide search finds `lienSaleGuard` only in `engine/lender.ts` (definition), `tools/registry/markets.ts`, `tools/registry/market-channels.ts`, and a comment in `engine/transaction-friction.ts:370,388`. None of the files above import it. Owned-land equity is an explicit eligible-collateral category in `src/farmbench/engine/lender.ts#eligibleCollateralFromState:129-152`, so land is a first-class pledgeable asset that `sell_land` will happily remove.

**`--seed 1` probe:** with lot `L-001` pledged, `settle_elevator {lotId:'L-001'}` returned `NOT_AT_ELEVATOR` — a storage precondition, never `SALE_REQUIRES_LIEN_RELEASE` — proving the handler does no lien check at entry. `sell_product` and `sell_direct` in the same probe set returned `SALE_REQUIRES_LIEN_RELEASE`, isolating the difference to the unwired call sites.

**Impact:** pledged land, hauled grain, forage, bulk lots, fish and perennial fruit can leave the farm with no lender consent and no covenant marker; the lender's collateral base silently evaporates.

**Fix:** add a shared `assertSaleAllowed(state, id)` in `src/farmbench/engine/lender.ts` wrapping `lienSaleGuard`, then call it at the top of each handler using the id it already resolves (`parcelId`, `lotId`, product id). Add a registry-level test enumerating all `sell_*` tools plus `settle_elevator` and asserting each either calls the guard or is documented as non-collateral with a reason.

---

## F3 — High: three of seven published covenants can never breach

**File/symbol:** `src/farmbench/engine/lender.ts#covenantInputsFromState:575-603` reads `funds['capex_cents']` (`:596`), `applications.includes('new_debt_without_consent')` (`:597`), and `applications.includes('collateral_sold_without_consent')` (`:599-601`). `covenantResults` (`:264-321`) turns these into `capex_cap`, `no_new_debt`, and `no_collateral_sale_without_consent`. A repository-wide search found **no writer** for any of the three keys; `pledge_collateral` writes `collateral_pledge:*`, not `collateral_sold_without_consent`.

**Live-caller chain:** `covenantResults` ← `checkLenderCovenants:620` ← `src/farmbench/engine/finance/lending-night.ts#covenantsNight:120` ← `src/farmbench/engine/finance-system.ts:119` (every Night) and ← `src/farmbench/tools/registry/finance.ts#get_lender_status:992` (every status read). All seven rows are therefore evaluated on live state, but the three inputs are constant.

**`--seed 1` probe:** `get_lender_status` at day 1 and in the day-307 season A/B reported `capex_cap observed:0 breached:false`, `no_new_debt observed:0 breached:false`, `no_collateral_sale_without_consent observed:0 breached:false` — including in the arm where a pledged tractor was actually sold (F1).

**Impact:** the published `LENDER_COVENANTS` set (`lender.ts:54-62`) overstates enforcement by three rows. A breach that should follow an unconsented collateral sale never posts a waiver fee or step-up, even on the paths where the sale is allowed to complete (F2).

**Fix:** write the markers from the handlers that create the facts — `capex_cents` from capital purchases, `new_debt_without_consent` from `borrow_operating_line`/`request_credit` when no consent key is present, `collateral_sold_without_consent` from the sale handlers in F1/F2 — then add a test that each marker can move `covenantResults` to `breached: true`. If the product decision is to enforce these purely as hard blocks instead, remove them from `LENDER_COVENANTS`/`COVENANT_THRESHOLDS` and `lat.md/finance.md#Lender covenants and collateral`.

---

## F4 — Medium: the agent cannot see pledge or lien state anywhere

**File/symbol pairs:** `src/farmbench/tools/registry/finance.ts#get_lender_status:967-1096` returns 15 keys, none of which is a pledge/lien field (verified at `:1067-1095`); `src/farmbench/engine/observe.ts#buildObservation` has 31 keys and no pledge/lien field.

**Live-caller chain:** `get_lender_status` is dispatched through `src/farmbench/runner/dispatcher.ts#invokeTool` and is registered in `src/farmbench/tools/registry/finance.ts:969`; `buildObservation` feeds every provider prompt and the `get_observation` tool. Both are live and reachable in the probes.

**`--seed 1` probe:** `statusDataKeys = [borrowingBaseCents, covenantBreached, covenants, covenantInputs, navCents, reviewWindowOpen, package, filedDocuments, lineLimit, rollover, standingBand, rating, whatIf, termLoans, defaultedLoanId]`; `observationMentionsPledge: false`. After `pledge_collateral`, the only evidence is the one-shot tool result.

**Fix:** add `pledgedCollateralIds`, `releasedLienIds`, and `enforcementActive` to `get_lender_status` data, derived from `isCollateralPledged`, `hasLienRelease` and `lenderFiledDocuments` over `state.programsState.applications`; add the same three fields as a compact `lender` view in `buildObservation`.

---

## F5 — Medium: covenant enforcement is silently gated on `file_lender_package`, so the default arm is advisory-only

**File/symbol:** `src/farmbench/engine/lender.ts#checkLenderCovenants:617-619` returns `state` unchanged if `clock.day < 306` **or** `lenderFiledDocuments(applications).length === 0`. The tool that writes those markers is `src/farmbench/tools/registry/finance-credit.ts#file_lender_package:345-390`.

**Live-caller chain:** `covenantsNight:120` → `checkLenderCovenants`; `get_lender_status:992-993` computes and publishes `covenantBreached` regardless of the gate, so the status can report a breach that the Night path will never act on.

**`--seed 1` probe:** two 306-`advance_one_day` seasons, both ending day 307 / 1224 ticks with `covenantBreached: true` and `insurance_maintained breached`. No-package arm: cash 9,349,716c, no covenant applications, no waiver notice, `standingBand: WATCH`. Filed-package arm: cash 9,324,716c (fee posted), `covenant_waiver:0`, `covenant_breach_open:0:insurance_maintained`, waiver notice, `standingBand: RESTRICTED`.

**Impact:** an agent that never discovers `file_lender_package` sees a permanent "breach" with no consequence; the benchmark would score that run as if the covenant system were decorative.

**Fix:** add `enforcementActive` and `nextCovenantCheckDay` to `get_lender_status` and `buildObservation` (F4), and emit a `COVENANT_REVIEW_INACTIVE` or `COVENANT_REVIEW_UPCOMING` notice when a breach exists but the gate is closed. If the intent is that covenants always bite, remove the filed-document early return and let a missing package only shrink `lineLimit` via `operatingLineLimit`.

---

## F6 — Medium: the rate step-up is debt-side only and has zero effect on a debt-free farm

**File/symbol pairs:** `src/farmbench/engine/lender.ts#covenantRemedy:335-353` returns `rateStepUpPts: 1`; `checkLenderCovenants:671-676` stores it as `funds.lender_spread_step_up_pts`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:60-67` adds it to `lineRateBps`; `src/farmbench/engine/finance.ts#accrueInterest:117-160` posts `interest`/`accrued_interest` and returns `state` unchanged when `debtCents <= 0` (`:123-125`).

**Live-caller chain:** `checkLenderCovenants` ← `covenantsNight:120` and `interestAccrualNight` ← `finance-system.ts:117`; both are live every Night. The step-up therefore changes pricing but never directly debits `finance.cashCents`.

**`--seed 1` probe:** with a 1,000,000c operating-line balance, one Night's `interestAccrualNight` left debt at 1,000,329c (step 0) vs 1,000,356c (step 1) — +27c — while `cashBefore === cashAfter === 11,000,000c` in both arms. The seed-1 opening has `debtCents: 0`, so the step-up was inert for the entire 306-day A/B; the only settlement difference was the 25,000c fee.

**Fix:** either document in `get_lender_status` that the step-up is debt-side (add `stepUpActive`, `stepUpBaseRateBps`, and `interestSinceBreachCents`), or post an explicit `lender_fee` ledger entry at remedy time so a debt-free breach still has an observable cost beyond the one-time waiver fee.

---

## F7 — Medium: cure window is zero-length and the waiver fires only once per year

**File/symbol:** `src/farmbench/engine/lender.ts#covenantRemedy:351` sets `cureByDay = COVENANT_CHECK_DAY` (306); `checkLenderCovenants:693-696` triggers default when `clock.day > COVENANT_CHECK_DAY`, so the deadline is already past the day it is issued. The waiver key `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}` at `:635-638` is one per year, so a later breach in the same year adds markers and keeps `standingBand: RESTRICTED` but posts no second fee or step-up.

**Live-caller chain:** `checkLenderCovenants:639` calls `covenantRemedy(breaches.length)`; the single waiver-key guard short-circuits all later fee postings in the same `yearIndex`.

**`--seed 1` probe:** the filed season at day 307 had `lender_cure_by:0:306` and the `COVENANT_WAIVER` notice both dated day 306; by day 316 `probe-duplicates.ts` found 1 waiver marker and 1 default marker with no further cash movement after the initial 25,000c fee.

**Fix:** introduce `CURE_WINDOW_DAYS` and set `cureByDay = COVENANT_CHECK_DAY + CURE_WINDOW_DAYS`, using that value in both `lender_cure_by:*` and the default condition. Key waivers by `(yearIndex, covenant)` or keep a paid-fee set so a genuinely new breach posts a fresh `covenantRemedy` fee/step-up.

---

## F8 — Low: stale "memo only / no pledge writer" documentation contradicts live callers

**File/symbol pairs:** `src/farmbench/engine/lender.ts#lienSaleGuard:479-484` comment says "Nothing pledges collateral in the current catalogue, so the guard is a no-op until a pledge writer exists"; `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE:362-390` publishes `mode:'memo_only'`, `enforced:false`, and a rationale that a hard lock would need three writers "that do not exist yet".

**Live-caller chain that disproves it:** pledge writers at `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral:437-534` and `src/farmbench/engine/finance.ts:454-471`; guard callers at `markets.ts:173,1106` and `market-channels.ts:220`; release writer at `finance-credit.ts#release_lien:541-589`. `describeLienLock()` has no live caller and is not exported on the public barrel (`src/farmbench/public/engine-finance.ts`).

**`--seed 1` probe:** `pledgeWritten: true`, `released: true`, and three `SALE_REQUIRES_LIEN_RELEASE` rejections confirm both the pledge writer and the hard guard are live.

**Fix:** delete `LIEN_LOCK_MODE`/`describeLienLock` or change them to report real coverage from a single source of truth; rewrite the `lienSaleGuard` comment to name the live writers and the three wired sale tools. `lat.md/finance.md#Lender covenants and collateral` needs no change — it already describes the intended behavior.

---

## F9 — Low: status observability quirks — `Infinity` → `null`, and the fee lands in a generic account

**File/symbol pairs:** `src/farmbench/engine/lender.ts#covenantResults:267-274` yields `Number.POSITIVE_INFINITY` for `currentRatio` when current liabilities are zero and for `debtToNav` when NAV ≤ 0; JSON serialization turns those into `null`. `src/farmbench/engine/lender.ts#checkLenderCovenants:643-654` posts the waiver to `professional_fees`, while `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS:55+` has no lender-specific fee account. The default branch at `:697-721` sets `defaultedLoanId` but posts no default fee.

**Live-caller chain:** `covenantResults` ← `get_lender_status:992` (agent read) and `checkLenderCovenants:620` (Night).

**`--seed 1` probe:** `status.covenants` row `min_current_ratio` had `observed: null` with `currentLiabilitiesCents: 0` at both day 1 and day 307; the waiver posting memo was `Covenant waiver request (0)` with account `professional_fees`; `probe-duplicates.ts` showed 1 default marker by day 316 with no extra cash movement.

**Fix:** serialize infinite observations as a bounded sentinel string (e.g. `">= 1.2"`) in `covenantResults` or at the `get_lender_status` boundary; add a `lender_fees` account to `CHART_OF_ACCOUNTS` and post waivers/defaults there; make default finalization post a balanced fee or relabel the notice as an administrative flag rather than a financial event.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Pledged tractor sold for 316,958c — `sell_machine` never calls `lienSaleGuard` |
| F2 | High | Land, elevator grain, forage, bulk lots, fish, perennial fruit and auctions all bypass the guard |
| F3 | High | `capex_cap`, `no_new_debt`, `no_collateral_sale_without_consent` inputs have no writers; 3/7 covenants are dead |
| F4 | Medium | No pledge/lien field in `get_lender_status` or `buildObservation` |
| F5 | Medium | Without `file_lender_package` a live breach is advisory-only; A/B cash delta is 0 vs 25,000c |
| F6 | Medium | Rate step-up changes accrued debt (+27c/Night at 1m line) but never cash; inert when debt-free |
| F7 | Medium | Cure-by day equals check day (306); waiver fires once per year regardless of later breaches |
| F8 | Low | "memo_only / no pledge writer" comments and `describeLienLock` contradict live callers |
| F9 | Low | Infinite covenant observations serialize to `null`; waiver booked to generic `professional_fees`; default posts no fee |
