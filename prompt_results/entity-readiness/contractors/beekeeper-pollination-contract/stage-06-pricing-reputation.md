# Stage 6 — Pricing and reputation

**Gate verdict: Fully functional** (source-verified) for the posted price; the
settled price is a separate defect (BK-2).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Fee formula | Pass | `max(1, round(calibrated × bidFactor))`, `bidFactor = 0.9 + uniform×0.2` (`registry-apiary-contracts.ts:178-185`). |
| Calibrated midpoint | Pass | `(6500+9000)/2 = 7750` (`calibrated-livestock.ts:385,420-426`). |
| Legacy catalog price not used | Pass | Live offers use the calibrated midpoint; `pollination_fee_cents_per_colony` 5000 is documented legacy (`apiary/README.md:9`). |
| Caller cannot supply fee | Pass | `accept_contract` uses `offer.feeCentsPerHive`; no input fee arg (`registry-apiary-contracts.ts:456`). |
| Hive value respected | Pass | `hive_value_cents` 25000 (`apiary.json:10`). |
| Standing / buyer gate bypass | Pass | Standing 50 and `buyerChannelGate` are not consulted in accept; nothing can bypass because nothing gates the posted fee. |

## Trace

- **Tool / schema:** `offers` / `accept_contract`.
- **Handler:** seeded RNG `uniform(seed,'apiary',yearIndex,'pollination-bid',0)`
  (`registry-apiary-contracts.ts:178-181`); without a seed the factor is 1.
- **Engine mutation:** `feeCentsPerHive` persisted on the contract (`456`).
- **Scheduler / Night:** settled fee uses `feeFactor` (`bees.ts:1637-1667`).
- **Persisted state / invariants:** fee is a non-negative safe integer
  (`invariants-livestock.ts:540-541`).
- **Observation / alert:** offer payload exposes the fee; settlement exposes
  `calibratedFeeBandCentsPerHive` and `calibratedFeeMidpointCentsPerHive`
  (`bees.ts:1704-1707`).
- **Ledger / NAV:** deposit at accept; balance at settlement.
- **Source symbols:** `calibratedPollinationFeeCentsPerHive`, `uniform`,
  `POLLINATION_SETTLEMENT_RISK_FACTORS`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The posted fee is the calibrated midpoint times a seeded bid factor. The
settled amount is not that fee times hives; see BK-2.
