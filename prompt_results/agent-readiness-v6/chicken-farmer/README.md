# Chicken farmer (layers / broilers) - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the poultry core loop is exposed, reachable and executed: `manage_poultry`, `buy_livestock`, `manage_livestock`, `process_livestock`, `sell_product`, species chores and predation each have exactly one provider-visible registration; the hatchery and layer-program Night passes have a live owner-only caller in `src/farmbench/engine/labor-system.ts#createLaborSystem` (lines 537-538).
- **Economic result:** **not established**. There is no fixed-seed layer/broiler-only margin. The only committed economic artifact is the mixed scripted reference year (`docs/reference/scripted-year-baseline.json`), which is unprofitable on all three published seeds. That artifact cannot prove or disprove persona profitability.

Context recorded: ruleset `realism_v1` (sole ruleset), opening scenario `standard`, horizon 365 days (1,460 ticks), seed unrecorded for any new run. No dispatcher probe was run (no operator authorization), so runtime behavior is **not re-probed**; claims below are **source-verified** or **committed-artifact** unless marked **historical**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) | Fully functional |
| 3 | Setup (hatchery / layer program) | [stage-3-setup.md](stage-3-setup.md) | Partially functional |
| 4 | Daily care | [stage-4-daily-care.md](stage-4-daily-care.md) | Fully functional |
| 5 | Health and breeding | [stage-5-health-breeding.md](stage-5-health-breeding.md) | Fully functional |
| 6 | Production | [stage-6-production.md](stage-6-production.md) | Partially functional |
| 7 | Harvest and sale | [stage-7-harvest-sale.md](stage-7-harvest-sale.md) | Fully functional |
| 8 | Profit | [stage-8-profit.md](stage-8-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence labels

- **source-verified** - read directly in current `src/farmbench` this session.
- **committed-artifact** - a checked-in artifact or lat.md statement; dated evidence, not proof of current runtime.
- **runtime-probed** - none in this audit.
- **historical** - prior audit notes, used only as leads.
