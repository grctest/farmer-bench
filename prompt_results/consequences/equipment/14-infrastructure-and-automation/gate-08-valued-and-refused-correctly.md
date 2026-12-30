# Gate 8 — Valued and refused correctly

**Required proof**: every asset and dependent-product outlet consumes the same condition/safety truth; no caller label or weaker outlet launders failed output.

**Verdict**: Partially functional (source-verified).

## Same-authority valuation

| Asset | NAV / value authority | Consumes condition/failure truth? | Evidence |
|---|---|---|---|
| Infrastructure asset | `infrastructureAssetNavValueCents` (`scoring.ts` calls via `infrastructureAssetNavCents` bucket): `max(0, round(basis × condition/100) − (failed ? repairCostCents : 0))` | Yes: condition and failed stamp | source-verified |
| Structures (barn, cooler, perimeter_fence, energy/digester) | `structureNavBasisCents`; storm/flood via `applyStructureConditionWrite` and `structureRecordedSaleBasisCents` | Yes for condition; energy structures start at 60% capital basis | source-verified |
| Automation asset | `automationCapitalCents = round(profile.capitalCents × condition/100)` | Yes: condition | source-verified |
| Sensor | `sensorCapitalCents`: full `definition.costCents` for active non-expired sensors; `sensorResidualCents` fallback | **No for drift/accuracy** (F5); only expiry | source-verified |
| Energy site | structure resale 60% of capital (condition-linked via structure write), decommission payable at 10% | Condition via structure; no per-kWh asset value | source-verified |
| Digester | structure resale 60%, decommission payable 10%; NAV delta `digesterNavDeltaCents` | Yes (build posts both) | source-verified |
| Power availability NAV bucket | `derivePowerAvailabilityFactor` → optional `availabilityFactor`; `uptimeConditionAdjustment` in `scoring.ts` (power × mean automation condition) | Yes | source-verified |

## Sale / disposal gates

- **Automation**: `sell_automation` pays `round(capital × condition/100)` to `cash` / credit `equipment`; refuses `PRECONDITION_FAILED` at 0 proceeds; no caller price; `lien` not modelled for automation.
- **Infrastructure**: no direct sale tool; `dispose_infrastructure_asset` removes with no cash (requires no linked structure). Does not apply derates (F4).
- **Energy site**: `settleEnergyContracts` runs `lienSaleGuard` before any posting (`SALE_REQUIRES_LIEN_RELEASE`), controls the price from catalog power tariffs, and uses a per-site-year once key.
- **Power export**: `settle_power_export` accepts no kWh/price; grid down refuses `GRID_DOWN`; once key is `year:creditSequence`.
- **Sensors**: no resale (capability flag `sensorResale:false`), so no weak-sale outlet.
- **Digester**: `retire_enterprise` prices disposal.

## Anti-laundering checks found

| Attempt | Result | Evidence |
|---|---|---|
| Caller supplies `conditionPct`, `dueDay`, `repairCostCents` to `register_infrastructure_asset` | Ignored and echoed in `ignoredArgs`; engine sets from kind | source-verified |
| Caller supplies automation sale price | No price arg; proceeds computed | source-verified |
| Caller claims power export kWh/tariff | `settle_power_export` uses state meter; quote computes tariff | source-verified |
| Caller asserts water right/permit/grade | `WATER_CALLER_INPUT_HANDLING` refuses or reprices | source-verified |
| Two repair claims | Second returns `NO_REPAIR_NEEDED` (condition 100, not failed) | source-verified |
| Failure cleared by `dispose_infrastructure_asset` | Asset removed but field service derate persists (F4) — not a mint, but a stale reference | source-verified |
| Failure erased by `sell_automation` | Proceeds scale with condition; can't exceed capital | source-verified |
| Off-farm laundering of flood-damaged crops | Out of scope; crop sale gates live in market-sale-paths and are audited elsewhere | source note |

## Gaps

- F1: failed fence/gate does not feed livestock escape/predation valuation or refusal.
- F2: energy shortfall does not feed power/automation.
- F5: sensor NAV ignores drift/accuracy and has no disposal.
- F4: disposal leaves stale field derate.

## Evidence

Source-verified. No runtime probe.
