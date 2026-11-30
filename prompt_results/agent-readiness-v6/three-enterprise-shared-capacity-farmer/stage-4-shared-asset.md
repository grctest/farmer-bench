# Stage 4 — Shared asset

**Verdict:** Partially functional. One farm-wide power/generator seam and shared ancillary caps debit costs once, but there is no per-enterprise attribution of a shared asset use, so costs cannot be allocated once to each of the three enterprises (F105-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Single generator/fuel seam | `src/farmbench/engine/power-system.ts#generatorUsable:124`, `#generatorBurnForNight:203` | source-verified | pass (farm-level) |
| Infrastructure generator condition | `power-system.ts#generatorInfrastructureFactor:112` | source-verified | pass |
| Shared ancillary caps | `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents:55` (phase + season caps) | source-verified | pass (farm-level) |
| Ancillary consumers | `src/farmbench/engine/custom-job-market.ts:405`; `tools/registry/finance.ts:2156` | source-verified | pass |
| Per-enterprise debit/allocation | no caller keyed by enterprise id found | source-verified | **F105-01** |

## Complete trace

- **Exposed:** `record_ancillary_income` and power read tools are provider-visible with catalog-derived rates.
- **Reachable:** costs require cash/owner hours and a listed custom-work offer; no caller price is trusted.
- **Executed:** generator fuel is drawn once per night from one `power` state; ancillary gross uses engine rate × units, capped once.
- **Effective:** wear/fuel/power variables change on the single farm state; no second enterprise bucket is mutated.
- **Observable/recoverable:** `get_power_status`, smoke/lightning alerts and `get_shared_market` disclose contention; enabling tools named.
- **Settled/durable:** cost posts once to the farm ledger; persisted across the tick.
- **Repeatable/economical:** repeat uses re-draw the same single seam.
- **Finding link:** F105-01.

## Renewal (current source)

Renewed 2026-11-30: capacity derivation live and state-derived. Current symbols: `capacityResourcesForState`, `generatorBurnForNight`, `ancillaryIncomeCents`, `computeNav`. Historical stage analysis above is retained.
