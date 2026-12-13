# Stage 5 - Capital and NAV

**Verdict: Effective in source. Purchases post equipment/cash once, residuals are condition-scaled, and the same asset is not counted twice.**

`buy_automation` posts a balanced equipment debit / cash credit, records one asset with a unique id, and (for the generator) installs capacity and fuel. `sell_automation` pays the condition-scaled residual, credits equipment, removes the asset, and clears generator power. Scoring values automation at the same condition-scaled residual and sensors at catalog cost until their lifetime expires.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `buy_automation` | `operations.ts:673` | source-verified |
| Exposed | `sell_automation` | `operations.ts:722-750` → `sellAutomationAsset` (`automation-assets.ts:573`) | source-verified |
| Exposed | `buy_sensor` | `src/farmbench/tools/registry/info-economy.ts:274` | source-verified |
| Exposed | `get_nav_breakdown` | `src/farmbench/tools/registry/observability.ts:1452` | source-verified |
| Reachable | cash and scale gates | `INSUFFICIENT_FUNDS`, `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED` (`automation-assets.ts:172-180`) | source-verified |
| Effective | unique ascending asset ids | `nextSequenceAfter('AUTO-ASSET', ...)` (`automation-assets.ts:181-193`) | source-verified |
| Effective | condition-based residual | `capitalCents * condition / 100` (`scoring.ts:372-383`, `automation-assets.ts:583-585`) | source-verified |
| Effective | sale clears generator power | `clearedPower` in `sellAutomationAsset` (`automation-assets.ts:603-626`) | source-verified |
| Effective | sensor residual expires with lifetime | `sensorCapitalCents` (`scoring.ts:385-407`) | source-verified |
| Effective | power-continuity haircut is a separate penalty, not a double count | `powerContinuityCents` (`scoring.ts:717-723`), opt-in bucket | source-verified |
| Settled | purchase and sale post once | `postLedgerEntry` (`automation-assets.ts:194-210`, `:586-598`) | source-verified |
| Durable | IDs and integer cents validated | `assertInfrastructureState` (`infrastructure-assets.ts`), `assertStateInvariants` (`invariants.ts`) | source-verified (existence) |
| Repeatable | cannot rebuy the same kind | `ALREADY_INSTALLED` (`automation-assets.ts:164-171`) | source-verified |
| Runtime | a capital season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| No pure-loss treatment: asset value stays on NAV | `automationCapitalCents` (`scoring.ts:372-383`) | source-verified |
| Sale proceeds equal the residual removed from NAV | both `capital * condition / 100` (`automation-assets.ts:584`, `scoring.ts:381`) | source-verified |
| Selling the generator removes kW/fuel/transfer | `automation-assets.ts:603-626` | source-verified |
| Sensor residual stops after catalog lifetime | `sensorCapitalExpiry` logic (`scoring.ts:385-407`) | source-verified |
| Forced-liquidation haircut exists on the NAV basis | `Haircut` table for `automation` in scoring | source-verified (table entry; rate not re-derived) |

## Gaps

- None established. The condition-based residual is consistent between sale and NAV, and the generator power record is cleared on sale.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
