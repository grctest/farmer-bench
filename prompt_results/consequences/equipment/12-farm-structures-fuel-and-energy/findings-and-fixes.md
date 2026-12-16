# Findings and fixes - farm structures, fuel and energy

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-12-01 - Medium - Two disagreeing authorities for yard-tank leak litres

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyYardTankLeak`
  (draw via `machinery.ts#fuelTankLeakLitres`, `(100-cond)/100 * 2` L, floored)
  versus `src/farmbench/engine/fuel-pricing.ts#postFuelTankLeakCostOnce`
  (priced via `#fuelTankLeakSettlement` -> `#tankLeakLossLitres`, `(40-cond) * 2` L).
- Caller chain: Night -> `applyYardTankLeak` -> inventory draw + cash settlement.
- Before/after (condition 20): the diesel lot loses 1 L, while containment
  (`850c/L`) + cleanup (`1,200c/L`) is billed on 40 L = 82,000c. At condition
  45 the lot still loses ~1.1 L/night while the settlement bills nothing.
- Ledger/NAV: the cash charge is not tied to the physical litres lost; the
  "cleanup restores the leaked quantity" claim is not true at these conditions.
- Fix: make one function the litre authority (e.g. `fuelTankLeakLitres`) and
  have both the draw and the settlement read it; restore exactly those litres.
- Regressions:
  - Negative: condition 20 -> drawn litres equal priced litres and the restored quantity.
  - Positive: condition 100 -> no draw, no bill.

### F-12-02 - Medium - One sandbag action protects every structure

- File/symbol: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  (`kind === 'flood' && action === 'sandbag'` maps every structure to
  `floodProtected: true` for the 2,500c playbook action).
- Before/after: one fee protects barn, shed, bin, fuel tank, water system and
  fence simultaneously; no per-asset selection or cost.
- Fix: scope the action to a named structure id (or price per structure), and
  consume the protection per flood event.
- Regressions: Negative: two structures need two actions or a per-asset fee.
  Positive: protected structure takes reduced flood exposure once.

### F-12-03 - Low - Sub-litre tank weep disappears silently

- File/symbol: `machinery-system.ts#applyYardTankLeak` (`Math.floor(...)`).
- Before/after: at high condition the draw is < 1 L and floors to 0 with no
  notice, though the seep is real.
- Fix: accumulate fractional litres on the lot or document the floor.
- Regressions: Negative: condition 99 over many nights accumulates to a whole litre.
  Positive: condition 100 stays exactly zero.
