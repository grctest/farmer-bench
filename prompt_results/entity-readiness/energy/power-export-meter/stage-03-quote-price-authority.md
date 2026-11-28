# Stage 03 — Quote and price authority — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: quote reads `exportMeterKwh` from state | `engine/power-system.ts:450-453` |
| source-verified: catalog-backed tariff with 8¢ fallback | `engine/power-system.ts:53-78,454-460` |
| source-verified: integer kWh and cents | `engine/power-system.ts:375,459` |
| source-verified: settlement tools ignore caller price/KWh and echo `ignoredArgs` | `tools/registry/diversification.ts:254-258,318-322` |

## Full implementation trace

**Public tool/action.** `sell_power_export` / `settle_power_export` call `powerExportQuoteCents(state)` with no price argument (`diversification.ts:253,317`).

**Registration/availability.** Phase `M/A/E`; quote is derived even when settlement later fails, so the agent sees the credit before the guard.

**Handler → engine mutation.** `powerExportQuoteCents` reads and rounds `state.extendedSystems.power.exportMeterKwh`, resolves prices through `catalogPowerPrices` (finite non-negative catalog values else `POWER_EXPORT_CENTS_PER_KWH = 8` / `POWER_BUY_CENTS_PER_KWH = 8`), and returns `exportableKwh`, `tariffCentsPerKwh`, `buyCentsPerKwh` and `creditCents = round(kWh × tariff)`.

**Scheduler/Night.** No Night re-pricing; each quote is derived from persisted state at call time.

**Persisted state/invariants.** Integer kWh and cents; no caller-controlled multiplier reaches the ledger.

**Observation/alert.** Quote fields are echoed in settlement result data; status omits the tariff (F-PE-02, Stage 07).

**Ledger/NAV/settlement.** Credit amount consumed by `settlePowerExport` is the same quote, so disclosed and posted values agree.

**Counterfactual note.** A below-floor or above-floor metered season changes `exportMeterKwh`, hence `creditCents`; the tariff stays state-derived rather than fixed by a caller. No runtime counterfactual was executed.

## Conclusion

Quote is meter-derived, integer and caller-proof. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
