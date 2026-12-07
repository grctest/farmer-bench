# Findings and fixes — Row-crop tractor (150 hp)

No Critical findings. Locations are source-verified in the current tree. No runtime probe was performed.

## RC150-01 — Cold-exposure loss has no annual exposure cap

- **Severity:** High
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2534-2593`), loss `:2578-2582`; `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:1525-1542`)
- **Prompt claims:** at most 6 exposures a year, ≤8% each.
- **Source does:** caps each night at 8% but decays by `1/(1+n×0.25)` with no exposure limit.
- **Why it matters:** unbounded condition/NAV loss over a freeze season can ground a 150 hp unit.
- **Fix:** add `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` and return unchanged when `exposureCount >= 6`.
- **Positive regression:** 10 freezing nights produce exactly six losses.
- **Negative regression:** laid-up and warm-season machines still take zero; nights 1-6 unchanged.

## RC150-02 — Automatic Night lay-up spends without a request or funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407`, `:2457-2474`)
- **Prompt claims:** the agent chooses lay-up.
- **Source does:** `automatic = true` lays up every idle machine with shed space in the freeze season, posting 8,500¢ with no cash check.
- **Why it matters:** hidden spend; cash can go negative (no non-negative cash invariant).
- **Fix:** gate the automatic branch on `layUpRequested` (or an options flag) and skip when cash is insufficient with a notice.
- **Positive regression:** no request + no cash → no post.
- **Negative regression:** requested lay-up still posts once and protects.

## RC150-03 — New-machine NAV exceeds the sale quote at mint

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts:1147-1181`; `src/farmbench/engine/machinery.ts:565-580`; `src/farmbench/engine/scoring.ts:574-577`
- **Prompt/design claims:** NAV and sale quote share one basis (`machinery.ts:556-564`).
- **Source does:** new units stamp `resaleValueCents = costCents`; the sale quote applies the 0.75 haircut.
- **Why it matters:** NAV is overstated by ~25% until the first wear write.
- **Fix:** stamp new units through `realisticResaleValueCents`.
- **Positive regression:** NAV equals sale quote on the purchase tick.
- **Negative regression:** purchase basis and ledger unchanged.

## RC150-04 — T2 acquisition is unreachable without a certified worker

- **Severity:** Medium
- **Location:** `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (`:38-50`); `src/farmbench/tools/registry/machinery.ts:842-854`
- **Prompt claims:** the agent can buy/lease the T2 tractor.
- **Source does:** refuses unless `operatorQualifiedTiers` includes T2 or an employed worker holds `equipment_training`; the shipped labour catalog has no such worker.
- **Why it matters:** a persona must first certify; the prompt does not mention this prerequisite. It is disclosed (`enablingTool: manage_workforce`), so it is friction rather than hidden state.
- **Fix:** document the certification step in the prompt, or seed one certified worker.
- **Positive regression:** after `manage_workforce(action:'certify')`, buy succeeds.
- **Negative regression:** an uncertified farm is still refused.

## RC150-05 — Prompt cites private Night functions as exports

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts:1166, 2323, 2404, 2614`
- **Prompt claims:** exported symbols.
- **Source does:** module-private functions called by `createMachinerySystem` (`:668-680`).
- **Fix:** export them or update the prompt.
- **Positive regression:** symbol lookup resolves.
- **Negative regression:** Night pass calls each once.

## RC150-06 — `dieselQuoteCentsPerL` moved out of `fuel-pricing.ts`

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:1329`
- **Prompt claims:** `fuel-pricing.ts#dieselQuoteCentsPerL`.
- **Source does:** the function lives in machinery; fuel-pricing owns constants/delivery.
- **Fix:** update the prompt reference.
- **Positive regression:** cited path resolves.
- **Negative regression:** all call sites keep the same quote.

## RC150-07 — Over-power implement pairing accepted without warning

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-922`)
- **Prompt claims:** under-powered or over-tier implements are refused.
- **Source does:** only minimum power is enforced; a 75 hp implement binds to the 150 hp tractor silently.
- **Fix:** add an over-power diagnostic to `ConfigureCheck` and surface it.
- **Positive regression:** 75 hp implement on 150 hp returns a diagnostic.
- **Negative regression:** 200 hp on 150 hp is still refused.

## RC150-08 — Cold-season wear multiplier is 4, not 2

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`); `machinery-system.ts:449-451`
- **Prompt claims:** cold `wearFactor` 2.
- **Source does:** freezing = 4, warm = 0.5.
- **Fix:** reconcile the constant or the documentation.
- **Positive regression:** a test pins the published value.
- **Negative regression:** warm multiplier unchanged.

## RC150-09 — Contractor fallback does not cover transport/hauling

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`)
- **Prompt claims:** `hire_contractor` is a genuine fallback when the tractor is out of service.
- **Source does:** hauling/trucking bookings are recorded-only and move no grain.
- **Fix:** wire contractor hauling to the transport settlement, or narrow the claim.
- **Positive regression:** an out-of-service tractor plus a hauling booking still moves grain.
- **Negative regression:** spray contracting still applies product and crop effect.
