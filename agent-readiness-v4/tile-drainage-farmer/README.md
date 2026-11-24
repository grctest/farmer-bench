# The tile-drainage farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a wet-field drainer whose edge is trafficability — installing tile, setting controlled-drainage outlets, repairing blowouts and keeping ditches/waterways open so waterlogged fields work sooner. In scope: all seven stages in prompt §3 (orientation, installation, operation, failure, infrastructure, field payoff, profit). Irrigation scheduling, fertility, pest control, marketing, livestock, home life and succession are out of scope except where a drainage decision changes them (`prompts/63-tile-drainage-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/tile-drainage-farmer/README.md` and `findings-and-fixes.md` fully plus v3 stage docs. v1/v2 had no folder; v3 was the baseline.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2/Post-v2/Final, V3 sweep, V3 findings remediation). The shared item is the profitability floor; the V3 remediation pass does not name drainage.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files and checking callers. v1/v2/v3 fixes were consulted, never trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** No install/outlet/blowout probe was repeated; no probe result is fabricated.

## Fresh bottom line

Most of the v3 drainage blockers are repaired. Controlled drainage is no longer cosmetic: `outletControlFactor` (`src/farmbench/engine/tile-drainage.ts:6-16`) is consumed by `effectiveDrainageCoefficientMmPerDay` (`:117-132`) and `tileBlowoutProbability` (`:364-367`), and `setDrainageOutlet` is a real tool action (`src/farmbench/engine/water-operations.ts:319-355`) — D-01 FIXED. `outletBlocked` is now settable through `manage_water_ops action=block|unblock` (`water-operations.ts:358-389`; `src/farmbench/tools/registry/water-operations.ts:140-146`) — D-02 FIXED. Observation now carries a drainage block (`src/farmbench/engine/observe-views.ts:1201-1214`) and a blowout alert with `enablingTool:'repair_tile'` (`src/farmbench/engine/observe-alerts.ts:604-610`) — D-03 FIXED (partial). `install_tile` now calls the `installTile` helper with design-based cost (`src/farmbench/tools/registry/field-work.ts:938-940,977,1013-1024`) — D-06 FIXED. Published profitability flags are verified **bidirectionally** (`scripts/check-reference-year.ts:13,40-55`), but the reference is only **2/3 profitable** (seed 1 −478,835¢ `profitable:false`; seeds 2–3 +945,707/+1,469,650¢ `true`) — D-07 is **PARTIAL**, not FIXED.

Still open: blowout repair orders are still created `proposed` with no machine/operator, though recovery is now discoverable (D-04 residual); and most published drainage helpers — daily dewatering, trafficability gain, condition decay, annual maintenance, yard-runoff routing — remain caller-free (D-05 residual). Waterway sediment is now priced (`src/farmbench/engine/agronomy.ts:716-729`).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| D-01 | High | FIXED | Controlled outlets now change drainage/blowout math. |
| D-02 | High | FIXED | Blocked outlet reachable via tool. |
| D-03 | High | FIXED (partial) | Drainage state in observation; outlet/inspection detail thin. |
| D-04 | Medium | FIXED (partial) | Repair still proposed; dedicated alert added. |
| D-05 | Medium | FIXED (partial) | Sediment/install wired; several helpers still dead. |
| D-06 | Medium | FIXED | Helper called with design-based cost. |
| D-07 | Low | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no drainage band. |
| W-01 | — | FIXED | Prior work-order/night-pass wiring intact. |

## Document map

| Document | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Waterlogging, drainage, outlets, blowouts in reads |
| [02-installation.md](02-installation.md) | Tile cost and design coefficient |
| [03-operation.md](03-operation.md) | Daily drainage, waterlogging factor, outlets |
| [04-failure.md](04-failure.md) | Blowouts, repair costs, sediment |
| [05-infrastructure.md](05-infrastructure.md) | Ditches, culverts, lanes, inspections |
| [06-field-payoff.md](06-field-payoff.md) | Trafficability gains and yield effect |
| [07-profit.md](07-profit.md) | Workable days, NAV, published profit flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **High** — a persona-defining action is cosmetic or unobservable.
- **Medium** — mechanic exists but is unreachable, un-settled, or requires manual recovery.
- **Low** — calibration/economics; mechanic works but the strategy is unrewarded.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.
