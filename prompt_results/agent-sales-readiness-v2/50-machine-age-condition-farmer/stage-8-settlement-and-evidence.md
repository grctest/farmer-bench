# Stage 8 — Settlement and evidence

Probes show age/condition helpers are live but repairs currently destroy value; the lens delta is a proxy.

**Runtime `[RP]` (seed 1).**
- `get_machinery_status` exposes condition 65, hours 3200, resale 1,800,000, full 2,769,231, saleQuote 337,500 for `utility_tractor_75`.
- `repair_machine conditionGain:25` → condition 90, resale 467,308, reported gain +129,808, cost 450,000.
- `sell_machine` with forged price settled at the engine quote (cross-reference prompt 48).

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `50-machine-age-condition-farmer`, seed `3`, `nav`, `deltaCents:349952`, `pass:true`. Transform: `machineLens(... 'machine condition + resale', SOUND, WORN, ['young','aged'])` at `runner/lifecycle-drivers-environmental.ts:1360-1366` — a proxy over machine value, not a repair-and-sale replay. It must not be cited as evidence that repairs compound NAV.

**Bottom line.** Age/condition-to-value transmission is live, but the repair NAV basis bug means the persona's core edge is currently negative in live state. Fix F-01 before claiming readiness.
