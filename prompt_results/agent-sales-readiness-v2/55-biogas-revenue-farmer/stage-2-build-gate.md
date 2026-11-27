# Stage 2 — Build gate

`buildDigester` enforces a herd-size threshold and a power predicate in real state, with explicit rejection codes and enabling tools. The v1 complaint that the power gate is inert by default still stands: `powerAvailable` returns true when no power seam exists.

## What works

- The herd gate is `head = Σ herd.head` and `head < DIGESTER_MIN_HEAD (100)` returns `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `navDeltaCents` and `enablingTool: 'buy_livestock'` (`src/farmbench/engine/diversified-enterprises.ts:249-250,840-852`). [[lat.md/environmental-systems#Manure storage and valorization]]
- The power gate (`:853-863`) returns `PRECONDITION_FAILED` with `reason: 'power_unavailable'`, `enablingTool: 'buy_automation'` and `secondaryEnablingTool: 'refuel_generator'`.
- `ALREADY_BUILT` and capital checks (`:864-879`) include `requiredCents`, `cashCents` and `annualRevenueCents`, so an agent can plan financing.
- Successful build charges 2,000,000c, appends a `DigesterState` and a structure with 1,200,000c resale (`capital × DIVERSIFIED_RESALE_SHARE`, `:880-923`), and returns `navDeltaCents: +200,000`. [[lat.md/scoring#NAV and outcomes]]

## What is broken or missing for an AI agent

- **F-02:** the power gate passes vacuously on a standard opening (no `PowerState`), so an outage must be reported before it can ever block a build; no scenario does that.
- The herd gate reads total head, not a feedstock inventory; an agent cannot see "how much manure is available" before building.
- **F-04:** no runtime scenario attempts a build below threshold or with the grid down, so the rejection codes are unit/source-verified only.

## How to fix

1. Publish `powerAvailable` in observation and add a seeded test where `report_grid_outage` blocks the build until a generator is installed/refuelled.
2. Add a feedstock readout derived from `dailyManureKg` to `get_enterprise_status`.
3. Add below-threshold and outage build steps to the biogas driver.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:249-250,835-924`; `src/farmbench/engine/power-system.ts:95-103`; `src/farmbench/tools/registry/diversification.ts:245-269`; [[lat.md/land-water#Farm utilities]] Probe unavailable (EIO), see F-10.
