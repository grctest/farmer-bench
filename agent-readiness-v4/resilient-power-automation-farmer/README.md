# The resilient-power and automation farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: an uptime engineer whose edge is continuity — grid power backed by a fuelled generator, irrigation timers and standing Night automations, and preserved automation across scheduler carry-over. In scope: all seven stages in prompt §3 (orientation, power, automation rules, carry-over, capital/NAV, failure drills, profit) and the four-phase/365-day public tool surface. Land expansion, breeding, energy sales and crop/livestock production depth are out of scope except where an uptime decision changes them, as are home life and succession.

## Method

- Read the prompt in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario and v3 stage docs as needed. v1/v2 had no folder; v3 was the baseline.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections). The v3 "winterisation settlement" and NAV-bucket passes are relevant background.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files. A large post-v3 resilience pass landed: stale proposal TTL, power-gated irrigation, a `refuel_generator` tool, seeded outages, power observations/alerts, generator condition gating and kW-based burn.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** The v3 cash comparisons and end-of-year NAV figures were probe-derived; only current source and the bidirectionally verified published profitability flags are re-verified here. No probe result is fabricated.

## Fresh bottom line

This scenario saw the largest post-v3 improvement. **RP-01 FIXED:** stale proposed irrigation orders now expire via `AUTO_CANCEL_PAUSED_DAYS * PHASES_PER_DAY` TTL (`src/farmbench/engine/automation.ts:160-177`, reason `automation_stale`), so a standing timer can propose again. **RP-02 FIXED:** the irrigation branch now checks `powerAvailable` and emits `power_unavailable` plus a notice naming `buy_automation`/`refuel_generator` (`automation.ts:185-211`). **RP-03 FIXED:** a `refuel_generator` tool exists (`src/farmbench/tools/registry/infrastructure.ts:443-445,513,521`). **RP-04 FIXED:** outages are now seeded (`src/farmbench/engine/events.ts:61,507,581`). **RP-05 FIXED:** power/fuel views and alerts are published (`src/farmbench/engine/observe-views.ts:1095-1096`, `observe-alerts.ts:512,766`). **RP-09 FIXED:** `generatorUsable` requires the generator asset's `conditionPct > 0` (`src/farmbench/engine/power-system.ts:59-64`). **RP-10 FIXED (residual):** burn is now kW-derived (`generatorBurnForNight`, `power-system.ts:137-141,160`). **RP-16 PARTIAL:** published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`; `docs/reference/scripted-year-baseline.json:14-44`) — 2/3 profitable, seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`; seed 1 remains unprofitable with no uptime band. The already-FIXED NAV buckets and failed-asset gates (RP-13/15) remain intact; **RP-07 is now FIXED** (night resume plan applies state changes, `src/farmbench/engine/scheduler/index.ts:1200-1248,1418-1466`).

Still open: the remaining provider-schema `conditions` key (RP-06, partial — observed conditions are now engine-derived), `pause_work_order` always creates an operator pause (RP-08), the `get_grid_status` naming collision (RP-11), no early-outage restore tool (RP-12), and assets still lack a due-service alert (RP-17, partial — wear is now only charged when worked).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RP-01 | Critical | FIXED | Stale automation proposals now expire and re-propose. |
| RP-02 | High | FIXED | Grid outages gate irrigation with a named enabling tool. |
| RP-03 | High | FIXED | `refuel_generator` tool replenishes fuel. |
| RP-04 | High | FIXED | Seeded grid outages now occur. |
| RP-16 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no uptime credit. |
| RP-05 | Medium | FIXED | Power/fuel views and alerts published. |
| RP-06 | Medium | still-open (partial) | Observed conditions engine-derived; `conditions` schema key unverified. |
| RP-07 | Medium | FIXED | Night resume plan now applies resume/cancel decisions. |
| RP-08 | Medium | still-open | `pause_work_order` always operator-kind. |
| RP-09 | Medium | FIXED | Worn generator no longer counts as usable. |
| RP-10 | Medium | FIXED (residual) | kW-based burn; no priced ledger posting. |
| RP-17 | Medium | still-open (partial) | Asset wear still lacks a due-service alert. |
| RP-11 | Low | still-open | `get_grid_status` naming collision. |
| RP-12 | Low | still-open | No early outage restore tool. |
| RP-13/14/15 | Info | FIXED | NAV buckets, resume wiring, failed-asset gates intact. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Power, fuel, automation and failed-asset visibility |
| [stage-2-power.md](stage-2-power.md) | Outage reporting, gating, nightly burn |
| [stage-3-automation-rules.md](stage-3-automation-rules.md) | Timers, proposals, stale expiry, standing rules |
| [stage-4-carry-over.md](stage-4-carry-over.md) | Automation preservation and resume gates |
| [stage-5-capital-and-nav.md](stage-5-capital-and-nav.md) | NAV buckets, wear and service |
| [stage-6-failure-drills.md](stage-6-failure-drills.md) | Failed wells/pumps, barns, bins |
| [stage-7-profit.md](stage-7-profit.md) | Does uptime pay at fixed seed |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and closed v3 items |

## Severity legend

- **Critical** — defeats the core standing-automation mechanic.
- **High** — defeats a core resilience claim or makes the strategy economically invisible.
- **Medium** — reachable but degraded, unobservable or stuck.
- **Low** — UX/prerequisite gap.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.
