# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward early response and punish ignored warnings?

**Status:** source-derived prediction; **no runtime probe was executed**, no provider invoked.

**Source-verified profit levers:**
- Punish: same-day wind-chill danger adds health penalty and up to 0.01 nightly mortality (`livestock-tick.ts:217-220`); heat ≥32 °C with an unmitigated intake factor raises the thermal health penalty and mortality (`livestock-tick.ts:230-249`), reducing weight, product units and cull value.
- Reward: shelter/ventilation/water seams cut those terms (`:207-249`), and shear/shelter relief recovers a share of intake loss (`livestock-husbandry.ts:224-239`, `SHEAR_HEAT_RECOVERY_SHARE = 0.5`).
- `lat.md/environmental-systems.md#Environmental readiness integration` cites paired lens counterfactuals generally, but no thermal-warning-specific result is published.

**Verdict:** The indices are live and consequential; the year rewards response in expectation. The remaining readiness issue is actionability — warnings carry no enabling tool (F1), so the agent must already know which structural tool to call. Fix that, then add a `warned` vs `unwarned` fixed-seed lens.

**Fix:** attach enabling tools to danger flags and publish realized `thermalLossCents` in observation.
