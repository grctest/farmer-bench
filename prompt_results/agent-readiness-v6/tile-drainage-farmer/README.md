# 63 — Tile-drainage farmer audit

Verdict: **Partially functional**
Technical: **Partially functional** (install→soil-water→trafficability chain live; blowout auto-order unbound, M-63-1; tile capital has no NAV asset)
Economic: **Not verifiable, and structurally adverse** — $950/acre install hits cash/NAV with no capital offset in scoring; yield/trafficability gains must repay it. No fixed-seed persona run re-probed.

Method: source-first TOOL_REGISTRY→schemas→availability→validate→invokeTool→handlers (field-work/water-ops/infrastructure/observability)→engine→agronomy soil flux/Night automations/scheduler→observation→ledger/NAV→invariants. Docs §1 via direct reads (`lat_locate`: no sections), README, CHANGELOG. Runtime **not re-probed**.

Resolved (re-verified, not re-reported): L-63-1 projectFieldBlocks drainage fields (get_field_status publishes drainage, observability.ts:2385-2404); TD-01 install validates TILE_DESIGN_BOUNDS (field-work.ts:1309-1319, tile-drainage.ts:95); TD-03 drainageNightEffects live Night caller (automation.ts#advanceDrainageNight:291 via runNightAutomations:512 via scheduler/index.ts:2041).

Still open: M-63-1 confirmed at agronomy-field-weather.ts:219-232 (proposed/unbound) with refinement re direct repair_tile. New: N63-1..N63-5.

| Stage | Doc | Gate |
|---|---|---|
| 1 Orientation | 01-orientation.md | Partial |
| 2 Installation | 02-installation.md | Partial |
| 3 Operation | 03-operation.md | Pass* |
| 4 Failure | 04-failure.md | Partial |
| 5 Infrastructure | 05-infrastructure.md | Partial |
| 6 Field payoff | 06-field-payoff.md | Pass |
| 7 Profit | 07-profit.md | Not verifiable |

Probe not run (seed1/365d intended only).
