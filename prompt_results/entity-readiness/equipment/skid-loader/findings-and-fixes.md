# Findings and fixes — the skid loader (`skid_loader`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SKL-USED-NAV | Medium | Open | Used purchase mints NAV ~58.6% below its 1,575,000¢ price |
| SKL-BREAKDOWN-DAYS | Low | Open | Breakdown ready days ignore the prompt's condition<20 rule |
| SKL-LAYUP-AUTO | Low | Open | Night lay-up hard-codes `automatic = true`, making `layUpRequested` inert |

No High or Critical finding is open. No runtime probe was performed; all evidence is source-verified or source-derived arithmetic.

---

## SKL-USED-NAV — Used purchase mints NAV ~58.6% below its price

**Severity:** Medium
**Status:** Open
**Stage:** 1, 10

**Claim.** A used loader costs 1,575,000¢ but is minted at condition 58 / 2,000 engine hours with
`fullConditionValueCents = purchase_price_cents = 3,000,000`. The engine's sale-quote basis then gives
`resaleValueAtCondition = 1,740,000`, `appraisalResaleCents` wear 0.40 + aging 0.10 → 870,000, and the
retained 25% haircut → **652,500¢**. Since scoring sums `machine.resaleValueCents` into NAV, the purchase
instantly destroys 922,500¢ of NAV. The buy tool reports `purchasePriceCents`, `used`, `delivered` and a
dealer quote, but no NAV delta, so the agent cannot price this at acquisition.

**Evidence.**
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` buy handler lines 1162–1196
  (used mint: condition `USED_MACHINE_CONDITION`, `engineHours: 2000`, `resaleValueCents:
  realisticResaleValueCents(...)`, `fullConditionValueCents = purchase_price_cents`).
- `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (line 580),
  `#resaleValueAtCondition` (line 506), `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (line 1897),
  `#machineAgeYears` (line 1844).
- `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (line 122) — wear `min(.6, h/5000)`,
  aging `min(.4, years×.05)`, `×(1-haircut)`.
- `src/farmbench/engine/scoring.ts` lines 780–781 — `machinery` NAV bucket sums `resaleValueCents`.
- `lat.md/scoring.md#Single-authority valuation adjustments` discloses that realistic resale is lower
  than book for the opening fleet; it does not disclose a 58.6% instant drop on a *newly bought used unit*.

**Fix (exact).** In `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy handler,
lines 1162–1196), surface the minted NAV and its delta in the `data` return — add
`navResaleCents: machine.resaleValueCents` and
`navDeltaCents: machine.resaleValueCents - costCents` alongside `purchasePriceCents`/`used`. Separately,
if the design intends a used unit to carry its purchase value into NAV at mint, change the used branch
so `resaleValueCents` is stamped to `costCents` (the used price) rather than `realisticResaleValueCents`,
leaving `fullConditionValueCents = purchase_price_cents` as the stable basis; then let the first wear/event
write apply the published haircut. Choose one of these two options explicitly and document it in
`lat.md/machinery-labor.md#Acquisition and auctions`.

**Regression scenarios.**
- Positive: Buy a used `skid_loader` at 1,575,000¢; the result reports `navResaleCents` and
  `navDeltaCents`, and the post-buy `get_nav_breakdown.machinery` delta equals that reported figure exactly
  once. A subsequent `sell_machine` realizes no *second* haircut beyond the published quote.
- Negative: A used purchase followed immediately by a direct sale must never yield a cash gain above the
  engine quote, and the opening NAV delta must not be negative-by-omission (undisclosed ~922,500¢ drop).

---

## SKL-BREAKDOWN-DAYS — Breakdown ready days ignore the condition<20 rule

**Severity:** Low
**Status:** Open
**Stage:** 6

**Claim.** The prompt specifies breakdown readiness of 2 days, or 5 days when condition <20. Current
source always prices a breakdown repair with `conditionGain: 20`, so `repairDowntimeDays` returns 2
(parts in stock), 4 (ordered, off-peak) or 7 (ordered, peak) days, independent of the loader's actual
condition. The mechanic is coherent with the published repair authority but differs from the stated rule.

**Evidence.**
- `src/farmbench/engine/machinery-system.ts` lines 488–501: `machineRepairQuote({ machine,
  conditionGain: 20, ..., vendor: 'dealer' })` then
  `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)`.
- `src/farmbench/engine/machinery.ts#repairDowntimeDays` (lines 1011–1039): base 2 if gain ≤20 else 4,
  parts delay 0/5/2, −1 express, −1 yard, floor 1.
- No source symbol keys readiness off `machine.condition < 20`.

**Fix (exact).** In `src/farmbench/engine/machinery-system.ts` (breakdown branch, lines 488–501), replace
the fixed `conditionGain: 20` with a condition-banded gain or explicit day authority, e.g.
`const breakdownDays = machine.condition < 20 ? 5 : 2;` and stamp
`readyTick: readyTickAfterDays(clock.ticks, Math.max(breakdownDays, repairQuote.days))`, keeping
`repairQuote.days` as the parts/season floor. Export `BREAKDOWN_READY_DAYS_LOW_CONDITION = 5` and
`BREAKDOWN_READY_DAYS = 2` from `src/farmbench/engine/machinery.ts` so docs/tests share one authority.

**Regression scenarios.**
- Positive: A loader at condition 25 that breaks down is ready in 2 days; one at condition 15 is ready in
  5 days (or the parts-delayed max, whichever is larger), with `readyTick` matching on the status tool.
- Negative: A breakdown at condition ≥20 must never produce a 5-day readiness, and a breakdown must still
  pause its bound work order and clear `outOfService` only when `readyTick <= clock.ticks`.

---

## SKL-LAYUP-AUTO — Night lay-up hard-codes `automatic = true`, making `layUpRequested` inert

**Severity:** Low
**Status:** Open
**Stage:** 8

**Claim.** `applyMachineLayUp` sets `automatic = true` unconditionally. The guard
`if (!automatic && machine.layUpRequested !== true) continue;` can never skip a machine, so every
non-laid-up, non-out-of-service, non-busy machine is laid up and charged 8,500¢ automatically during
freeze season whenever a covered shed exists. The agent cannot choose to keep the loader out over winter,
and the explicit `lay_up_machine` tool's `layUpRequested` stamp has no effect on the Night pass.

**Evidence.**
- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` lines 2442–2463 (`const automatic = true;`
  and the dead `!automatic &&` guard; the `NOT_REQUESTED` notice branch is unreachable).
- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` lines 1659–1667 sets
  `layUpRequested: false` after a successful paid lay-up, so the field is not even left true for the
  Night pass to observe.

**Fix (exact).** In `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, replace the literal
`const automatic = true;` with a resolved option from `MachinerySystemOptions`, e.g.
`const automatic = options.layUpAutomatic === true;` (default `false` in `standard`, enabled only in a
ruleset that documents mandatory lay-up). Restore the reachable `NOT_REQUESTED` notice and the per-machine
`machine.layUpRequested !== true` skip, and keep the existing shed/condition/busy/cash gates. Update
`lat.md/machinery-labor.md#Acquisition and auctions` to state which ruleset auto-lays-up.

**Regression scenarios.**
- Positive: On `standard`, an explicit `lay_up_machine` call lays up the loader and posts 8,500¢ once; a
  loader never requested stays out (and takes the capped cold-exposure loss) with an actionable
  `MACHINE_COLD_EXPOSURE` notice naming `lay_up_machine`.
- Negative: Enabling auto-lay-up in a ruleset must not double-post the 8,500¢ for a machine the tool
  already laid up, and a laid-up loader must remain unavailable to `configure_machine` and work-order
  binding until the next year.

---

## Resolved since prior audit (not re-reported as open)

Current source was re-derived independently; the prior report in this folder is a historical lead.
The following are resolved and are not defects today:

1. **SKL-COLD-CAP** — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` enforced in
   `machinery-system.ts#applyMachineColdExposure` line 2643; lay-up cover checked line 2625.
2. **SKL-CAL-SCOPE** — `machinery-logistics.ts#calibrationKindsForMachine` maps `loader: ['tyres']`
   (365-day interval in `calibration.ts#CALIBRATION_INTERVAL_DAYS`).
3. **SKL-ATTACH-UNOWNED / SKL-F01** — `machinery-configure.ts#configureMachineToolEntry` requires an
   owned fleet record via `resolveFleetBinding` (lines 252–260), returning `UNKNOWN_MACHINE` with
   `enablingTool: 'buy_machine'`. The prompt note naming SKL-F01 as open is stale relative to source.
4. **COMMON-06** — `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` includes
   `recommendationId`; `fallbackArgKeysFor` folds it into the provider schema.
5. **COMMON-08** — `machinery-logistics.ts#layUpToolEntry` posts one 8,500¢ ledger pair and returns
   `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes.
6. **Invariants at effect/tick boundaries** — `dispatcher.ts` line 1620 calls
   `assertStateInvariants(nextState)` on post-invoke state.
7. **F-EQ-02** — `machinery-system.ts` line 671 runs `applyMachineOdometer` in the unconditional pass.
8. **config-obs / struct-spread** — status publishes configure/installed options;
   `machinery-repair.ts#repair_structure` checks delivered/grounded/out-of-service/laid-up and `construct`
   capability (lines 536–560).

Back to the [pack index](README.md).
