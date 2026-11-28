# Stage 5 — Pivot C: exit or re-scope

Stage verdict: **Partially functional** (F15-02, Medium). Evidence: **source-verified**.

## Scope

`cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `retire_enterprise`; sunk costs, wages, lease obligations, asset disposal, crop/lot effects and domain deactivation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | exit tools registered once with real actions. | source-verified |
| Reachable | Enterprise/asset prerequisites; phase gates. | source-verified |
| Executed | `retire_enterprise` handler clears records (diversification.ts:641-747). | source-verified |
| Effective | Livestock/apiary exit clears records but does NOT settle linked inventory, work orders, contracts or cash (F15-02). | source-verified |
| Observable/recoverable | `NOT_FOUND` on repeat; apiary contracts marked `settled` with `fulfilledColonies: 0`. | source-verified |
| Settled/durable | Energy/digester branches pay payable up to cash; livestock/apiary do not post settlement. | source-verified |
| Repeatable/economical | Sunk costs per branch; livestock/apiary exit leaves orphaned lots (F15-02). | source-verified |

## Complete trace

- **Public tool / action and schema:** `retire_enterprise target=livestock/apiary/energy/digester`, plus cancel/terminate/fire/sell tools.
- **Registration and availability predicate:** `diversificationToolEntries:621-747`; enterprise presence.
- **Handler:** Livestock branch sets `state.livestock = []` (649); apiary branch sets `apiary: []`, `apiarySeams: []`, contracts `settled`/`fulfilledColonies: 0` (654-674); energy branch pays payable and removes sites (675-747).
- **Engine mutation:** Records removed; no inventory/work-order/contract settlement for livestock/apiary.
- **Scheduler / Night caller:** None at exit.
- **Persisted state and invariants:** Records cleared; NAV may retain orphaned lots.
- **Observation / alert:** `unpaidDecommissionCents` reported in energy branch data only.
- **Ledger / NAV / settlement:** Energy/digester post ledger; livestock/apiary do not (F15-02).

Exact source symbols: src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:621-747; src/farmbench/engine/bees.ts (booking-fee `settlementKind`).

## Positive path

Retire an energy site with sufficient cash; assert decommission payable cleared and structure removed.

## Negative / guard path

Retire a flock holding a wool lot; assert inventory/work orders/contracts/cash are settled (currently they are not — F15-02).

## Findings raised in this stage

F15-02. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`; `diversification.ts` unchanged). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
