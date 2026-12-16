# Stage 5 - Energy cost

- Status: **works** (cost side is real).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` (815), `#irrigationEnergyKwh`, callers `water-rights.ts:1845` and `tools/registry/water.ts:263`, `power-system.ts:375-391`.

## What works

- Irrigation pumping energy is priced from delivered volume, pump efficiency (clamped 0.05..1), 1.8 kWh/ML and 12 c/kWh, returned in whole safe-integer cents, with live callers on irrigation settlement and the water status tool.
- Outage nights post generator fuel to `utilities`/`cash`; automation and greenhouse energy post through the same expense account. Power consumption therefore debits cash as a real cost.

## What is broken

No defect on the cost side. The asymmetry is the point of the lens: costs settle, but there is no matching credit for self-generated surplus (stage 6).

## Fix

None.
