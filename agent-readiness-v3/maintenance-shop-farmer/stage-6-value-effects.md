# Stage 6 — Value effects

## Intended behavior

Repair quotes and resale value should scale from a stable full-condition basis so fixing low-condition iron cannot compound NAV. `lat.md/machinery-labor#Machinery wear` states that each machine carries a stable `fullConditionValueCents` and that "resale value and repair quotes scale from that basis rather than from the current resale value, so repairing a low-condition machine cannot compound NAV." `lat.md/scoring#NAV and outcomes` says NAV is the single source of truth, and `lat.md/validity-evidence#Baselines` records that the stable basis removed a low-condition repair NAV compounding that had made one seed look profitable. `lat.md/state-model#NAV views` exposes `navFor`.

## What works now

- The stable basis exists and is persisted: `scenario.ts` stamps `fullConditionValueCents: machine.resale_value_cents` on every starting machine (`src/farmbench/engine/scenario.ts:312-324`), and `fullConditionValueCents` is the fallback-aware accessor (`src/farmbench/engine/machinery.ts:124-132`).
- `resaleValueAtCondition` is computed from that basis, so ordinary wear and the `repair_machine` tool update resale proportionally to condition (`src/farmbench/engine/machinery.ts:134-147,108-122`).
- The intended fix is present in the standard repair tool: `repair_machine` quotes `repairQuoteCents(fullConditionValueCents(machine), conditionGainApplied, express)` (`src/farmbench/tools/registry/machinery-repair.ts:174-178`), so a repair costs exactly the value it restores (before the yard half-price discount).
- `computeNav` sums machine `resaleValueCents` directly (`src/farmbench/engine/scoring.ts:172-174`), so a condition change has an immediate, one-for-one NAV effect; `navFor(state, 'holding')` returns that total (`src/farmbench/engine/state/nav.ts:29-35`).
- Non-crop insurance also reads `machine.fullConditionValueCents ?? machine.resaleValueCents`, showing the basis is used elsewhere (`src/farmbench/engine/non-crop-insurance.ts:395`).

## What is broken or missing now

1. **Shop repair still uses the old basis (MSH-01, High).** `openRepairJob` calls `repairQuoteCents(machine.resaleValueCents, 20, false)` (`src/farmbench/engine/shop.ts:251`). Seed-1 probe: `utility_tractor_75` started at condition 65, resale 1,170,000c, full 1,800,000c. Shop quote = 234,000c, while completion raised resale by 360,000c (65→85 on the full basis). The action alone therefore mints **+126,000c of NAV** — exactly the compounding the doc says was removed. A `repair_machine` repair would have quoted 360,000c and been NAV-neutral.
2. **Near-full machines are overcharged (MSH-01 follow-on).** The fixed `conditionGain: 20` quote ignores applied gain: at condition 95 only 5 points are restorable but the agent pays for 20; `completeRepairJob` still calls `repairMachine(machine, 20, job.quoteCents)` and relies on the clamp (`src/farmbench/engine/shop.ts:302-306`).
3. **Scheduled service mints NAV too (MSH-04, Medium).** `runScheduledMaintenance` restores condition with `repairMachine(machine, 100 − machine.condition, 0)` and charges `machineMaintenanceCostCents(machine)` (`src/farmbench/engine/machinery-system.ts:878,904-927`). That cost is `round(resale * 0.02) + 12,000` from the *current* resale (`src/farmbench/engine/machinery.ts:37-44`). Probe: at condition 85 (resale 1,530,000c) it charged 42,600c for +270,000c of resale = **+227,400c NAV**.
4. **Event damage leaves value inconsistent (MSH-05 follow-on, Low).** A seed-1 401-day run produced `condition: 0` with `resaleValueCents: 1,170,000`; a shop repair then wrote resale down to 360,000c, destroying 810,000c of NAV in one action. Probes recorded NAV −1,056,347c across that two-day window (including nightly costs).
5. **Forced-liquidation basis not exercised by the shop.** `navFor(..., 'forced')` applies `FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/state/nav.ts:29-35`); the shop's NAV effects were measured on the holding basis, and no shop tool reports both bases to the agent.
6. **No resale quote preview in the shop tool.** `manage_shop status/due` never reports the machine's `fullConditionValueCents`, expected quote, or expected resale delta, so the agent cannot compute uptime-per-dollar from the public surface even though the engine has all the inputs.

## Exact fixes

- Replace `repairQuoteCents(machine.resaleValueCents, 20, false)` with `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)` in `src/farmbench/engine/shop.ts:251`, where `appliedGain = Math.min(20, 100 − machine.condition)`. This makes the shop match `src/farmbench/tools/registry/machinery-repair.ts:174-178` and `lat.md/machinery-labor#Machinery wear`.
- Price scheduled service from the same basis: change `machineMaintenanceCostCents` (`src/farmbench/engine/machinery.ts:37-44`) to `repairQuoteCents(fullConditionValueCents(machine), 100 − machine.condition, false)` plus the published service fee, so restoring 15 points costs 15% of 1.8M rather than 2% of 1.53M + 12,000.
- Normalize event damage in `src/farmbench/engine/events.ts:211-216` so condition and resale never diverge.
- Add a `quote` action to `shopToolEntries` (`src/farmbench/tools/registry/shop.ts`) that returns `fullConditionValueCents`, `currentResaleValueCents`, `appliedGain`, `quoteCents`, `downtimeDays`, and `projectedResaleDeltaCents` for a (machine, part) pair, without mutating state. This is the agent-facing "uptime per dollar" calculation.
- Include both `holding` and `forced` NAV in the shop quote preview via `navFor` (`src/farmbench/engine/state/nav.ts:29-35`) so repair decisions cannot silently switch basis.
