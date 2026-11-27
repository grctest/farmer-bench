# Stage 2 — Acquisition and distinctness (`skid_loader_blade`)

**Stage verdict:** Partially functional (new/used/lease work and the entity is not a free label; lease id caveat SLBLADE-005). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| New 180,000¢ / used 90,000¢ / lease 4,800¢/mo from catalog, 0-day lead | `catalog/data/equipment.json:466-491`; `tools/registry/machinery.ts#buy_machine:844-1257`, `#lease_machine:1681-1879` | source-verified | Executed / Effective | Pass — prices from catalog, no caller economics |
| Used mint at condition 58 / 2000 h | `tools/registry/machinery.ts:1167-1197`; `engine/machinery.ts#USED_MACHINE_CONDITION:512`, `#realisticResaleValueCents:477-492` | source-verified | Executed | Pass |
| Caller cannot acquire a free label on base loader | `tools/registry/machinery.ts#buy_machine:846-859` (`UNKNOWN_EQUIPMENT`), `:909-915` (caller `machineId` ignored/echoed), `:1258-1276` (ledger debit) | source-verified | Reachable / Effective | Pass |
| Distinct `machineId` per acquisition, engine-issued | `tools/registry/machinery.ts#nextMachineId:264-272`; `engine/equipment-acquisition.ts#buyMachine:53-80` | source-verified | Settled | Pass |
| Lease months 1+11 scheduled, ledger posted | `tools/registry/machinery.ts:1805-1843`; `engine/equipment-acquisition.ts#leaseMachineCostCents:107-112` | source-verified | Settled | Pass |
| Caller-supplied machineId on lease | `tools/registry/machinery.ts:1740-1742` | source-verified | Reachable | Fail — SLBLADE-005 |

## Full trace

- **Public tool / schema:** `buy_machine` (`phase: M/A/E`, schema keys `equipmentId`, `used`, `financed`, `machineId`, `options` verified in `input-schema-fallbacks.json#buy_machine`); `lease_machine` (`#lease_machine`).
- **Availability:** T1 passes `machineTierAllowedFor` (`engine/equipment-acquisition.ts:38-50`) with no certificate; cash gate at `:1151-1157` / `:1798-1804`.
- **Handler / engine mutation:** catalog lookup → option parse → idempotency marker (`equipmentOrderKey:229-244`) → `applyEffects` `equipment`/`cash` posting → `buyMachine` append; used `resaleValueCents` uses `realisticResaleValueCents` so the buy/sell spread cannot mint NAV.
- **Scheduler/Night:** 0-day lead means `machineDelivered` (`engine/machinery.ts:567-575`) returns true immediately; lease payments settle in `finance/obligations-night.ts#machineryLeaseNight`; lease return at expiry.
- **State / invariants:** `state.machinery.machines`, ledger, `state.scheduled`; `assertStateInvariants` enforces unique machine ids (`state/invariants.ts:1003`) and non-negative money.
- **Observation:** `get_machinery_status` discloses `leased`, `leaseRemainingDays`, `resaleValueCents`, `fullConditionValueCents`; rejection codes `UNKNOWN_EQUIPMENT`, `INSUFFICIENT_CASH`, `USED_UNAVAILABLE`, `LEASE_UNAVAILABLE` are state-preserving.
- **NAV:** distinct `fullConditionValueCents` basis per machine; `scoring.ts:546-548`.

## Finding references

- SLBLADE-005 (Medium) — lease caller machineId.
