# Stage 3 — Critical load

**Verdict:** Functionally supported. The generator auto-transfer carries load on outage nights with real fuel burn and a Night caller; one latent asset-gate inconsistency remains (M104-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Generator usability | `src/farmbench/engine/power-system.ts#generatorUsable:125-141` (kW/fuel/autoTransfer/asset) | source-verified | M104-02 (latent) |
| Power availability | `power-system.ts#powerAvailable:155-164` — grid up or usable generator meeting installed load | source-verified | pass |
| Night carry + fuel burn | `power-system.ts#advancePowerNight:232-281` burns `generatorNightFuelLitres`, posts utilities/cash, decrements reserve once | source-verified | pass |
| Live Night caller | `automation.ts#runNightAutomations:376,640` ← `scheduler/index.ts:1871` | source-verified | pass |
| Chore gating | `powerAvailable` read by `herd-work.ts:420`, `farm-security.ts:450`, `diversified-enterprises.ts:925`, `scoring.ts` | source-verified | pass |
| Install path consistency | `automation-assets.ts#buyAutomationAsset:208-218` installs asset + power seam; `infrastructure.ts#refuel_generator:664-668` requires kW>0 | source-verified | pass (mitigates M104-02) |

## Complete trace

- **Exposed:** `buy_automation(assetKind=generator_auto_transfer)` and `refuel_generator` registered once each with schemas admitting asset kind and litres.
- **Reachable:** cash for asset/fuel; refuel requires an installed generator (`generatorKw > 0`).
- **Executed:** Night pass advances outage, burns load-based litres, posts a utilities/cash entry and syncs `finance.cashCents`.
- **Effective:** `powerAvailable` gates automated chores and security, so critical loads stay alive on carried nights; fuel is consumed and priced once. `automation-effects.ts#generator_auto_transfer` is a notice-only install-time case, but the real carry is here, so it is not a "notice-only standby switch" defect.
- **Observable/recoverable:** `observe-alerts.ts` publishes a low-reserve/fuel-nights alert with `refuel_generator`; no destructive failure.
- **Settled/durable:** fuel ledger entry and reserve persist; asset condition wears through Night.
- **Repeatable/economical:** repeat outages burn fuel each carried night; profitability not re-probed.
- **Finding link:** M104-02.

## Renewal (current source)

Renewed 2026-11-30: M104-02 resolved — `generatorUsable` no longer false without the asset. Current symbols: `reportGridOutage`, `generatorUsable`, `lienSaleGuard`, `credit_request_seq` notice ids, `settlePowerExport`. Historical stage analysis above is retained.
