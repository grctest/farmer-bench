# Stage 5 - Repair effect

**Question:** does a repair improve condition and condition-scaled resale value in live state?

**Status: works mechanically; the NAV return on repair is negative at dealer prices for a typical machine, and one writer bypasses the resale authority.**

## What the docs promise

`lat.md/machinery-labor.md#Machinery wear` says `repairMachine` returns units to service and that repair quotes are priced from `fullConditionValueCents`. `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` says `completeRepairJob` applies the same real condition gain. `lat.md/crops.md` states `withRecomputedResale` is the single condition/resale write, loss-making on a worn machine so a resale cannot mint NAV.

## What the code does (live chain)

- `src/farmbench/tools/registry/machinery-repair.ts`: `repair_machine` validates `conditionGain` (1-100, default 20), resolves the vendor/worker, prices `machineRepairQuote` (`machinery.ts:1129-1172`), checks the once-key, writes `repairMachine(...)` into `machinery.machines` (`machinery-repair.ts:369-390`), posts the repairs/cash/inventory ledger entry (`415-441`) and returns `valueGainCents`/`netNavCents` (`478-483`).
- `src/farmbench/engine/machinery.ts#repairMachine` (`machinery.ts:466-475`) -> `withRecomputedResale` (`561-574`) -> `realisticResaleValueCents` (`580-595`).
- Quote basis: `dealerRepairQuoteCents` (`machinery.ts:1062-1072`) prices from `resaleValueAtCondition(machine, machine.condition)` (condition-only, no hours/age/haircut). The half-price yard labour is `machinery.ts:1158-1161`.
- NAV effect: `repairValueGainCents` (`1078-1091`) is `realistic(restored) - realistic(now)`; `repairNetNavCents` (`1094-1102`) is that minus cash cost only.
- Other live repair writers: `runScheduledMaintenance` (`machinery-system.ts:2680-2802`) and `completeRepairJob` (`src/farmbench/engine/shop.ts`).

## What works

- Repair is a real state mutation: condition rises, resale is recomputed from the stable basis, cash and inventory post through the balanced ledger, downtime sets `outOfService`/`readyTick`, and paused operator work orders are persisted for resume.
- Idempotency is real: `repairLedgerOnceKey` plus `hasLedgerOnceKey` refuses a replay before any cash or condition write (`machinery-repair.ts:321-334`).
- Dry run is available because `machinery` is a `DRY_RUN_DOMAINS` entry (`lat.md/tool-domains.md#Dry run`), so an agent can see the quote before paying.
- The probe confirms the write: `utility_tractor_75` 65 -> 85 condition, resale 337,500 -> 441,346, machinery NAV 5,130,000 -> 5,233,846.

## What is broken or missing for an AI agent

1. **Repair does not pay for itself in NAV at dealer prices.** Runtime probe P2: the 20-point dealer repair charged 360,000c and raised the machinery bucket by 103,846c, a net NAV change of -256,154c (the handler's own `netNavCents`). The quote basis is condition-only while the NAV gain is hours- and age-discounted and haircut 25%: for this machine NAV gain is 5,192c per condition point (0.0019 of the 2,769,231c basis) against 18,000c dealer cost per point (0.0065 basis). The break-even condition solves `condition = 100 * (1 - wear - aging) * 0.75`; it is 18.75 for this 3,200 h / 3 y tractor (37.5 at yard half-price), and 37.5 / 75 for a fresher 2,000 h / 2 y machine. At the opening condition 65, neither channel compounds NAV.
2. **`repairNetNavCents` omits the parts leg.** The ledger debits repairs by `parts + labour` but credits inventory by `parts` (`machinery-repair.ts:419-438`); the reported net NAV subtracts only `costCents = labourCents` (`machinery-repair.ts:320,479-483`), so a yard repair's reported net is overstated by the consumed parts value.
3. **The shop and the direct repair quote different amounts for the same gain.** `openRepairJob` prices `repairQuoteCents(fullConditionValueCents(machine), ...)` (`shop.ts:344-347`) while `repair_machine` prices the condition-scaled resale. At condition 58 the shop charges about 72% more for the same 20 points.
4. **A direct condition/hours write bypasses the resale authority.** `src/farmbench/engine/state/opening-scenarios.ts:117-124` changes `condition` and `engineHours` on seed-varied openings without recomputing `resaleValueCents` or the basis. No live season caller uses `buildOpeningState` (`loadOpeningScenario` has no caller in `src/`), so severity is low, but it violates the single-write rule.
5. **Wear uses pre-increment hours.** `applyMachineWear` calls `withRecomputedResale(machine, condition)` before adding `hours` to `engineHours` (`machinery.ts:280-285`), so the stored resale is one wear event stale on hours.
6. **New-machine NAV cliff.** A new machine is carried at full cost (`machinery.ts:1178-1196`) but the first wear write applies the 25% resale haircut plus wear/aging (`transaction-friction.ts:133-136`), so one hour of use can drop its NAV by about 25%.

## Fixes

- Price `repair_machine` from the same NAV basis it creates, or publish both quotes and make the charged one explicitly the wholesale quote; today the docs say the full-basis quote is audit-only while the charged quote is "NAV-consistent", which the probe contradicts above condition 18.75 for this machine (37.5 at yard). Minimum: show `valueGainCents`, `netNavCents` and the break-even condition in `get_machinery_status` before the call.
- Include `quote.partsCents` in `repairNetNavCents` at the call site (`machinery-repair.ts:479`) or rename the field to `netCashNavCents`.
- Route `opening-scenarios.ts` through `withRecomputedResale` after setting hours.
- Reorder `applyMachineWear` to update `engineHours` before recomputing resale.
- Stamp new machines with `realisticResaleValueCents` at purchase, or document and test the cost-until-first-wear rule as a deliberate holding mark.

## Evidence

| Claim | Evidence |
|---|---|
| Repair writes condition/resale | source-verified: `machinery-repair.ts:369-390`; runtime-probed P2 |
| NAV gain < dealer cost | runtime-probed P2: 103,846 vs 360,000 |
| Parts leg omitted | source-verified: `machinery-repair.ts:419-438` vs `479-483` |
| Shop quote differs | source-verified: `shop.ts:344-347` |
| Bypass writer | source-verified: `opening-scenarios.ts:117-124` |
| Hours lag | source-verified: `machinery.ts:280-285` |
| New-machine cliff | source-verified: `machinery.ts:1178-1196`; `transaction-friction.ts:133-136` |
