# Findings and fixes — Row-crop tractor (150 hp)

No Critical findings. Locations are source-verified in the current tree. No runtime probe was performed.

Enhancement pass (2026-12-08): every finding was re-derived from current source. Counts: 8 confirmed, 1 corrected, 0 invalidated, 0 new. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days if it is ever run). See `verification.md` for queries and evidence classes.

## RC150-01 — Cold-exposure loss has no annual exposure cap

- **Severity:** High
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2534-2611`), loss `:2579-2582`; `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:1525-1542`)
- **Prompt claims:** at most 6 exposures a year, ≤8% each.
- **Source does:** caps each night at 8% but decays by `1/(1+n×0.25)` with no exposure limit.
- **Why it matters:** unbounded condition/NAV loss over a freeze season can ground a 150 hp unit.
- **Fix:** add `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` and return unchanged when `exposureCount >= 6`.
- **Positive regression:** 10 freezing nights produce exactly six losses.
- **Negative regression:** laid-up and warm-season machines still take zero; nights 1-6 unchanged.

Re-verified: `machinery-system.ts:2574-2592` still increments `coldExposureCount` per machine-night and applies `baseLoss × max(0.1, 1/(1+count×0.25))`; a grep for `MACHINE_MAX_COLD`, `exposureCount` and `coldExposure` finds no annual limit anywhere in `src/` (source-verified). The current function spans `:2534-2611`. The fix is valid as written and does not regress the per-year counter reset at `:2575-2577`.

## RC150-02 — Automatic Night lay-up spends without a request or funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407`, `:2457-2474`)
- **Prompt claims:** the agent chooses lay-up.
- **Source does:** `automatic = true` lays up every idle machine with shed space in the freeze season, posting 8,500¢ with no cash check.
- **Why it matters:** hidden spend; cash can go negative (no non-negative cash invariant).
- **Fix:** gate the automatic branch on `layUpRequested` (or an options flag) and skip when cash is insufficient with a notice.
- **Positive regression:** no request + no cash → no post.
- **Negative regression:** requested lay-up still posts once and protects.

Re-verified: `applyMachineLayUp` begins `const automatic = true;` at `:2405` and posts `MACHINE_LAY_UP_COST_CENTS` (`:2318`) through `applyEffects` at `:2457-2474` with no `cashCents` comparison (source-verified). `assertStateInvariants` has no non-negative-cash rule (`state/invariants.ts:1449-1458` only publishes machinery value fields), and `finance/lending-night.ts:108` draws on the operating line when cash is negative, so the hidden spend can also pull credit. The fix is valid as written.

## RC150-03 (Medium; scope corrected) — New-machine NAV exceeds the sale quote at mint

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts:1147-1181`; `src/farmbench/engine/machinery.ts:565-580`; `src/farmbench/engine/scoring.ts:574-577`
- **Prompt/design claims:** NAV and sale quote share one basis (`machinery.ts:556-564`).
- **Source does:** new units stamp `resaleValueCents = costCents`; the sale quote applies the 0.75 haircut.
- **Why it matters:** NAV is overstated by ~25% until the first wear write.
- **Fix:** stamp new units through `realisticResaleValueCents`.
- **Positive regression:** NAV equals sale quote on the purchase tick.
- **Negative regression:** purchase basis and ledger unchanged.

Re-verified: the mint stamp is still `resaleValueCents: used ? realisticResaleValueCents(...) : costCents` (`tools/registry/machinery.ts:1163-1181`), scoring still sums `machine.resaleValueCents` (`scoring.ts:574-577`), and `machineSaleQuoteCents` still routes through `realisticResaleValueCents` (`machinery.ts:1773-1778`) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1765`) and the hours/age appraisal (`transaction-friction.ts:127-142`).

**Corrected scope:** the same basis split also affects the opening fleet, which is stamped at the catalog anchor and protected by an invariant (`scenario.ts:590-635`, especially `:617-635`). The opening 150 hp unit books **3,800,000¢** NAV at condition 55 / 5,800 h, while `machineSaleQuoteCents` returns about **427,500¢** (`3,800,000 × (1 − 0.6 hours-wear − 0.25 age) × 0.75`), an ~89% gap: hours and age are applied on top of an anchor that already prices a used machine. The new-unit case is 7,000,000¢ NAV vs 5,250,000¢ quote. The original finding is right but covered only the purchase mint; the opening stamp is the larger instance. Severity stays Medium because "NAV is book value" remains a product choice, but the `machinery.ts:556-564` comment says NAV and quote share one basis, so the divergence is a defect against stated intent.

**Improved fix:** stamp new purchases through `realisticResaleValueCents`, and either (a) derive the opening fleet's `fullConditionValueCents` from the catalog new price and stamp `resaleValueCents` through the same appraisal, or (b) exempt the opening anchor from re-appraisal at the sale outlet. One basis must own both readers; applying only the purchase-side fix leaves the opening gap.

## RC150-04 — T2 acquisition is unreachable without a certified worker

- **Severity:** Medium
- **Location:** `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (`:38-50`); `src/farmbench/tools/registry/machinery.ts:842-854`
- **Prompt claims:** the agent can buy/lease the T2 tractor.
- **Source does:** refuses unless `operatorQualifiedTiers` includes T2 or an employed worker holds `equipment_training`; the shipped labour catalog has no such worker.
- **Why it matters:** a persona must first certify; the prompt does not mention this prerequisite. It is disclosed (`enablingTool: manage_workforce`), so it is friction rather than hidden state.
- **Fix:** document the certification step in the prompt, or seed one certified worker.
- **Positive regression:** after `manage_workforce(action:'certify')`, buy succeeds.
- **Negative regression:** an uncertified farm is still refused.

Re-verified: `machineTierAllowedFor` is unchanged at `equipment-acquisition.ts:38-50`; the refusal is `machinery.ts:842-854` and repeats on the lease path (`machinery.ts:1684`). The precise scope: the opening state (`scenario.ts:762-811`) has no `labour` block at all, so it ships **no workers**, not merely no certified worker, and `operatorQualifiedTiers` is never seeded anywhere in `src/`. The certificate is earned from `CERT_EXAM_IDS` (which includes `equipment_training`) through `manage_workforce(action:'certify')` (`workforce.ts:1117-1124`). The fix is valid as written.

## RC150-05 — Prompt cites private Night functions as exports

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts:1166, 2323, 2404, 2614`
- **Prompt claims:** exported symbols.
- **Source does:** module-private functions called by `createMachinerySystem` (`:668-680`).
- **Fix:** export them or update the prompt.
- **Positive regression:** symbol lookup resolves.
- **Negative regression:** Night pass calls each once.

Re-verified: the four cited lines are still module-private functions — `applyCalibrationConsequences` (`:1166`), `applyMachineOdometer` (`:2323`), `applyMachineLayUp` (`:2404`) and `runScheduledMaintenance` (`:2614`); none has an `export`. Of the machinery-system symbols the prompt names, `applyMachineLayUp` and `runScheduledMaintenance` are private, while `createMachinerySystem` (`:259`) and `MACHINE_LAY_UP_COST_CENTS` (`:2318`) are exported (source-verified). The fix is valid as written.

## RC150-06 — `dieselQuoteCentsPerL` moved out of `fuel-pricing.ts`

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:1329`
- **Prompt claims:** `fuel-pricing.ts#dieselQuoteCentsPerL`.
- **Source does:** the function lives in machinery; fuel-pricing owns constants/delivery.
- **Fix:** update the prompt reference.
- **Positive regression:** cited path resolves.
- **Negative regression:** all call sites keep the same quote.

Re-verified: `dieselQuoteCentsPerL` is `machinery.ts:1329-1360`; its own comment (`:1322-1327`) states the symbol lives here while `fuel-pricing.ts` owns `DIESEL_PRICE_CENTS_PER_L`, `FUEL_DELIVERY_FEE_CENTS_PER_L` and `fuelDeliveryCostCents` (`fuel-pricing.ts:21-55`). Callers include `machinery-logistics.ts:796`, `inputs.ts:975`, `observe.ts:249` and `scheduler/index.ts:1932`. The fix is valid as written.

## RC150-07 — Over-power implement pairing accepted without warning

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-910`)
- **Prompt claims:** under-powered or over-tier implements are refused.
- **Source does:** only minimum power is enforced; a 75 hp implement binds to the 150 hp tractor silently.
- **Fix:** add an over-power diagnostic to `ConfigureCheck` and surface it.
- **Positive regression:** 75 hp implement on 150 hp returns a diagnostic.
- **Negative regression:** 200 hp on 150 hp is still refused.

Re-verified: `checkMachineConfigure` is `machinery.ts:832-961`; the only power branch is `powerHp === null || powerHp < requiredPowerHp` at `:896-910`, then capability (`:911-922`) and header-mount (`:923-937`) checks. No over-power or tier check exists at pairing; `machineTierAllowedFor` is consulted only at acquisition. A T3 implement on this T2 unit is refused only because the catalog's T3 implements (e.g. `beet_defoliator_lifter`, 200 hp) exceed 150 hp, so the missing tier ceiling has no separate reachable consequence here (source-verified). The line range in the heading is corrected to the power gate itself; the fix is valid as written.

## RC150-08 — Cold-season wear multiplier is 4, not 2

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`); `machinery-system.ts:449-451`
- **Prompt claims:** cold `wearFactor` 2.
- **Source does:** freezing = 4, warm = 0.5.
- **Fix:** reconcile the constant or the documentation.
- **Positive regression:** a test pins the published value.
- **Negative regression:** warm multiplier unchanged.

Re-verified: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), consumed as `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct)` (`machinery-system.ts:449-451`); the same constant also drives `inputs.ts:1005` and `tools/livestock/registry-livestock.ts:1804` (source-verified). The fix is valid as written.

## RC150-09 — Contractor fallback does not cover transport/hauling

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`)
- **Prompt claims:** `hire_contractor` is a genuine fallback when the tractor is out of service.
- **Source does:** hauling/trucking bookings are recorded-only and move no grain.
- **Fix:** wire contractor hauling to the transport settlement, or narrow the claim.
- **Positive regression:** an out-of-service tractor plus a hauling booking still moves grain.
- **Negative regression:** spray contracting still applies product and crop effect.

Re-verified: `RECORDED_ONLY_CONTRACTOR_SERVICES` contains `baling`, `hauling`, `trucking` (`hire-contractor.ts:60-64`). The immediate trucking/hauling path validates `lotId`/`bushels` (`:786-829`) but only echoes `hauledLotId`/`hauledBushels`/`dest` in the response (`:1166-1174`) and posts the contractor expense (`:1085-1097`); it never calls `applyHaulWorkOrder`. The tool description now discloses recorded-only and names `haul_load` (`:199`), but the response fields read as if grain moved (source-verified).

**Improved fix:** in the contractor-haul branch, either invoke the same `applyHaulWorkOrder` settlement the owned truck uses (with the deterministic receipt id) or drop the `hauledLotId`/`hauledBushels`/`dest` echo and return an explicit `NO_GRAIN_MOVED` with `enablingTool: 'haul_load'`. Regression scenarios: (positive) both trucks out of service + hired hauling moves bushels out of the named lot and issues a receipt; (negative) contractor spraying still applies product and crop effect, and a one-way truck move is unchanged.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| RC150-01 | Confirmed — no annual cap, decay only (`machinery-system.ts:2574-2592`) |
| RC150-02 | Confirmed — `automatic = true`, unchecked 8,500¢ post (`machinery-system.ts:2405,2457-2474`) |
| RC150-03 | Corrected — still true; scope widened to the opening-fleet anchor stamp; severity unchanged |
| RC150-04 | Confirmed — tier gate re-verified; opening ships no workers at all |
| RC150-05 | Confirmed — all four cited lines still module-private |
| RC150-06 | Confirmed — `dieselQuoteCentsPerL` at `machinery.ts:1329` |
| RC150-07 | Confirmed — only the minimum-power gate exists (`machinery.ts:896-910`) |
| RC150-08 | Confirmed — `COLD_WEAR_MULTIPLIER = 4` |
| RC150-09 | Confirmed — hauling/trucking recorded-only |

Counts: 8 confirmed / 1 corrected / 0 invalidated / 0 new. No runtime probe was performed; no runtime success is claimed.
