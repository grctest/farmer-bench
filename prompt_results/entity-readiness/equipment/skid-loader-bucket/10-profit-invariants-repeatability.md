# Stage 10: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — no fixed-seed 365-day dispatcher run was executed, so a profitable season for the bucket cannot be claimed. Source arithmetic and invariant wiring are **source-verified**/**source-derived**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All acquisition/configure/work/repair/sale tools are registered and provider-visible |
| Reachable | PASS | Opening cash 10,000,000c; structures at condition 60–80; 365-day horizon |
| Executed | PASS (static) | Handlers, engine writers and scheduler/Night callers are wired; runtime not re-probed |
| Effective | PARTIAL | Construct gain is flat (Critical); used NAV basis is discounted at mint (Medium) |
| Observable and recoverable | PASS | Status, alerts and enabling tools present |
| Settled and durable | PASS | Ledger double-entry, once-keys and post-invoke invariants present |
| Repeatable and economical | NOT VERIFIED | No runtime probe; source-derived flip arithmetic is strongly negative |

## Complete trace (reconciliation, source-derived)

1. **Acquire:** new 150,000c / used 75,000c / lease 4,000c per month for 12 months (`equipment.json` 455–457; `machinery.ts#machineryToolEntries` 890–892, 1742–1745). Owner hours 0.25 per acquisition (`src/farmbench/engine/equipment-acquisition.ts#EQUIPMENT_ACQUISITION_OWNER_HOURS`).
2. **Configure:** 0.5 h switch and 4 km switch travel (`machinery.ts#ATTACH_SWITCH_HOURS`/`#SWITCH_TRAVEL_KMH`); charged to a bound order or returned as `plannedOnly` (`machinery-configure.ts` 718–781, 852–854).
3. **Work:** a `construct` order restores exactly 10 condition points (`infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT`); fuel 5 L/h from a 70 L loader tank (`machinery-system.ts#FALLBACK_BURN_L_PER_H`, `machinery.ts#defaultFuelCapacityL`); wear from mud/frost/forced factors (`applyMachineWear`).
4. **Service/repair:** 100 h / 500 km service; repair quote from current resale basis and 0/5/2-day parts delay (`machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`).
5. **Resale:** `machineSaleQuoteCents` → 3% commission and 15,000c transport (`machinery.ts#auctionSettlement`).
6. **NAV:** `src/farmbench/engine/scoring.ts#computeNav` sums `machine.resaleValueCents` (780–781); forced-liquidation machinery haircut 0.75 (`scoring.ts` 1056).
7. **Invariants:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1620); ledger balance, unique ids, machine/work-order references and lay-up structure references are checked.

## Source-derived year arithmetic (not runtime-probed)

| Path | Cash out | NAV recognised at acquisition | Immediate sale net | Observation |
|---|---|---|---|---|
| New bucket | 150,000c | 150,000c | ≈ 94,125c (150,000 × 0.75 × 0.97 − 15,000) | ≈ 55,875c immediate loss; new-vs-quote divergence is a reported machinery-domain split (`lat.md/scoring.md`) |
| Used bucket | 75,000c | 32,625c | ≈ 16,646c | ≈ 58,354c immediate loss; catalog used price is not the recognised basis (SLB-USED-NAV) |
| Lease bucket | 4,000c/month (48,000c/year) | 0 (`resaleValueCents: 0`, `fullConditionValueCents: 48,000`) | Cannot sell or auction (`LEASED_MACHINE`) | Pure operating expense; no equity |

Construction value delivered per bucket-hour cannot be computed from source because the gain is a flat 10 points per completed order (SLB-CONSTRUCT-GAIN): one short dig order and a full day of earthmoving both restore 10 condition points on the structure. Hours, attachment rating and load do not price the outcome. Therefore **technical support** (the loop is wired) and **economic viability** (unknown, and source arithmetic shows immediate resale losses) are reported separately, as the prompt requires.

## Repeatability

- Condition and hours are persisted on the machine record and advanced by every tick (`src/farmbench/engine/machinery-system.ts#createMachinerySystem`); no phase/year boundary resets them. A second season starts from the carried machine state, so hours/condition persist (**source-verified**).
- Idempotency: construct completion is keyed by `lastConstructWorkOrderId` (`infrastructure-assets.ts` 1571); repair by `repairCompletionKey`/`isRepairDuplicate` (`machinery.ts` 2553–2588); acquisition by persisted order marker (`machinery.ts` 924–957); ledger by `POST-` sequence and once-keys.
- Guard paths fail safely (stage 9), so a rejected retry cannot mint money or mutate state.
- **Not proven:** no fixed-seed 365-day run was executed, so "reaches terminal state without harness faults" is **not verifiable** in this audit.

## Resolved since prior audit (do not re-report as open)

- **"Invariants only at effect/tick boundaries"**: **resolved source-verified** — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1620).
- **SLB-DOC repair-basis drift**: **resolved** — `lat.md/machinery-labor.md` now describes the stable `fullConditionValueCents` repair basis, matching `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (1062–1072) and `#machineRepairQuote` (1129).

## Findings

- **SLB-03-ECON (Medium, open)** — economics not evidenced; no fixed-seed profitable year and no priced construction value. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
