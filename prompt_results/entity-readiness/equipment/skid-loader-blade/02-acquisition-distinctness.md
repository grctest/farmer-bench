# Stage 2 — Acquisition and distinctness

**Verdict: Partially functional.** New/used/lease acquisition for `skid_loader_blade` is source-wired with the published prices, 0-day lead, used 58/2,000 h mint, and caller-forged ids are ignored. The used option's minted NAV (~39,150¢ vs 90,000¢ price) is a material economic finding (BLF-USED-NAV, Medium).

**Persona:** seed `3`, `standard`, fresh farm, 365 days. **Runtime:** not re-probed.

## Evidence matrix

| Gate | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `buy_machine` order 44, `lease_machine` order 68, both `machinery`, `M/A/E`; fallback args include `equipmentId`, `used`, `financed`, `options`, `recommendationId`, `machineId` | single registration each; schema admits handler keys (`input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`) | resolve catalog row, price, tier gate, idempotency, ledger post, mint machine | n/a (synchronous) | `machinery.machines[]`, `programsState.applications` order markers, term loan/lease stamps | `get_machinery_status` shows owned blade; `recommendationConsumed` | equipment debit / cash credit; lease month-1 + 11 scheduled | `registry/machinery.ts#buy_machine` (831), `#lease_machine` (1681) | source-verified | Pass |
| New price | `equipmentId: 'skid_loader_blade'`, `used` false | catalog row found | `costCents = 180000`, `leadTimeDays = 0`, condition 100, 0 h | n/a | `purchaseCostCents`, `fullConditionValueCents = costCents`, `resaleValueCents = costCents` | delivered immediately | NAV +180,000 at mint | `equipment.json` (484), `buy_machine` (890–893, 1165–1196) | source-verified | Pass |
| Used price + mint | `used: true` | `used_price_cents` non-null | `costCents = 90000`, `condition = 58`, `engineHours = 2000`, `resaleValueCents = realisticResaleValueCents(...)` | n/a | same, with used basis | delivered immediately | NAV ≈ +39,150 (BLF-USED-NAV) | `buy_machine` (866–876, 1162–1196), `machinery.ts#USED_MACHINE_CONDITION` (654), `#realisticResaleValueCents` (580) | source-verified | Pass (economic finding) |
| Lease price | `equipmentId`, `lease_machine` | catalog `lease_cents_per_month = 4800` | `leaseMachineCostCents(4800, 1)` = 4,800 now; 11 scheduled; leased flag + expiry | Night `repossessExpiredLeases` | `leased`, `leaseExpiry*`, no equity | status shows `leased`, `leaseRemainingDays` | cash debit + payable | `lease_machine` (1716–1745), `equipment-acquisition.ts#leaseMachineCostCents` (102), `machinery-system.ts#repossessExpiredLeases` (1618) | source-verified | Pass |
| No free label | caller `machineId` ignored | `nextMachineId` authoritative | caller id echoed in `ignoredArgs`; duplicate id/equipment refused | n/a | unique id + duplicate-equipment gate | n/a | no mint | `buy_machine` (902–969) | source-verified | Pass |

## Complete trace

- **New.** `buy_machine` resolves the catalog row, checks `machineTierAllowedFor` (T1 always allowed), parses factory options, computes `costCents = 180000`, `leadTimeDays = equipmentLeadTimeDays(equipment) = 0`, refuses orders whose lead exceeds the horizon (not triggered), issues `machineId` from `nextMachineId`, posts an `equipment`/`cash` ledger pair and mints a machine with condition 100, 0 h, `fullConditionValueCents = costCents`, `resaleValueCents = costCents`. It stamps the loader-family 70 L tank via `loaderFuelStamp`.
- **Used.** `used: true` selects `used_price_cents = 90000`; the machine is minted at `USED_MACHINE_CONDITION = 58`, `engineHours = 2000`, `lastServiceEngineHours = 2000`, `fullConditionValueCents = 180000` (the *new* price), and `resaleValueCents = realisticResaleValueCents(...)`. Arithmetic: 180,000 × 0.58 = 104,400; wear 0.40 + age 0.10 → ×0.50 = 52,200; retained haircut 0.75 → **39,150¢**. This is BLF-USED-NAV.
- **Lease.** `lease_machine` reads the published 4,800¢/month, calls `leaseMachineCostCents` for the month-1 debit, schedules eleven more, sets `leased`/expiry, and is barred from sale/auction. Night `repossessExpiredLeases` removes expired units.
- **Distinctness.** Each acquisition is a separate machine record; `configure_machine` binds only an owned record; `get_machinery_status` and NAV treat them independently.
- **Idempotency/rejection.** Repeat identical buy calls replay via the `equipment_order:` marker; caller-forged `machineId` is echoed and ignored; a second acquisition of the same equipment id returns `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine`. All rejections are non-destructive.

**Finding(s):** BLF-USED-NAV (Medium, open). **Resolved:** COMMON-06 (`recommendationId` admitted) — see findings doc.

Back to the [pack index](README.md).
