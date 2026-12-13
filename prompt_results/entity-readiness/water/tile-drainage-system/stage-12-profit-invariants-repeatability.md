# Stage 12: Profit, invariants and repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; economics source-derived, not measured.

Source-derived one-year reconciliation for one field of A acres:

| Line | Cents | Source |
|---|---|---|
| Install (year 1) | -95,000 x A | `tile-drainage.ts:143-159` |
| Annual tile maintenance | -250 x A | `tile-drainage.ts:661-666` |
| Annual waterway maintenance | -1,200 x A x fraction | `tile-drainage.ts:668-673` |
| Blowout repair (expected) | -7,600 x A x P(blowout) | `tile-drainage.ts:559-570`, `:517-557` |
| Benefit | unmeasured: waterlogging relief (WFPS -0.05 at full relief), trafficability reopen, sediment reduction | `tile-drainage.ts:275-291`, `:293-331`, `:368-426`, `:618-659` |

The benefit is a real engine effect but its yield/NAV value is a runtime
quantity. A single seed cannot establish profitability and no run was made, so
the **economic result is not established**.

Invariants: `assertDrainageState` (`invariants-extra.ts:2060-2130`) bounds the
design, fractions, condition and trafficability gain. The drainage record is
plain persisted state, so the grid, condition, blowout and outlet survive a
tick and a year boundary; decay and maintenance are year-stamped
(`automation.ts:308-380`).

Repeatability: a second season re-runs decay, maintenance and blowout draws
(seeded by absolute day and field id, `agronomy-field-weather.ts:182-197`), and
`tileBlowout`/condition persist until repaired. Guard paths fail safely:
already tiled, frozen ground, no blowout, insufficient cash - each is a specific
non-destructive rejection.

Stage verdict: **technical support: supported; economics: not established**.
