# Scenario-readiness audit: the fuel-logistics farmer

Fresh v3 audit of the narrow "fuel quartermaster" strategy: never-empty tanks at the lowest price, bought on bulk tiers, kept above reserve, delivered when it beats stockout, with weight uplift priced into burn.

## Scope

- Persona: a fuel-only agent. It buys bulk diesel on tier breaks, refuels the yard tank before windows, avoids reserve breaches, and times delivery against fieldwork. It does not tune machines, schedule work, trade, or repair except where a fuel decision directly changes those.
- Lens: is the fuel tech tree exposed, reachable, and functional (real state mutation and settlement) end-to-end over a fixed-seed 365-day season through the public tool surface?
- Out of scope: farmer home life/succession, machine repair, work scheduling, non-fuel input purchasing, and marketing except where a fuel decision directly changes them.
- Output: docs only. No source, `lat.md/`, CHANGELOG, or other folders were modified.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Priority docs: `lat.md/machinery-labor.md`, `lat.md/finance.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/engine-support.md`.
2. No v1/v2 `fuel-logistics-farmer` folder exists (new prompt 82). Skimmed the related v3 `input-bulk-buyer-farmer/stage-3-bulk-fuel.md` and `maintenance-shop-farmer` docs for cross-reference only; all findings below were re-derived from current source.
3. Adopted the persona and used fixed seed `1` through the public dispatcher (`createRun` → `createSession` → `invokeTool`; no live model provider). Probes confirmed: tier pricing, capacity guard, delivery→inventory settlement, machine refuel/burn, stockout stall and recovery, ledger postings, observation surface, and a full 365-day run.
4. Traced all seven section-3 stages for exposure, reachability, and real settlement.
5. Verified against the source symbols named in section 4: `src/farmbench/engine/machinery.ts#`, `src/farmbench/engine/supply-shocks.ts#`, scheduler capacity/cost paths, `src/farmbench/tools/registry/machinery.ts#` / `machinery-logistics.ts`, and `src/farmbench/engine/observe.ts#buildObservation`.

## Fresh bottom line

Most of the fuel tree is genuinely live now (post-v2 remediation landed): bulk tiers price correctly, the yard-tank capacity guard works, delivered diesel settles into a real inventory lot with a ledger posting and notice, machine refuel draws down a real tank, weight uplift feeds burn, winter grade changes cold-start risk, and a dry tank really stalls work. The loop breaks in three places that matter to this persona:

1. **Two fuel orders in one tick crash the run** with duplicate scheduled-item IDs (F-01, CRITICAL, NEW). The `refuel` tool is otherwise the cleanest path to a bulk order, and a quartermaster who tops up two machines or places two yard orders in a phase will hit this.
2. **Fuel is charged twice and bulk discipline does not touch the dominant cost** (F-02, HIGH, NEW). The scheduler posts a flat $12/h `fuel` cash expense for every worked hour regardless of tank state, while diesel purchases separately post `fuel_expense`/inventory. A 5% bulk rebate on delivered litres never reduces the per-work charge.
3. **The catalog's fuel supply shock is inert** (F-03, HIGH, NEW). `shock-fuel-rationing` (1.5x price, 60% rationing) is in the catalog and `get_supply_shocks` reports it, but `refuel` uses a hardcoded 120c/L+15c/L and rationing only touches `input_delivery`, never `fuel_delivery`.

Also open: no reserve floor (F-04), no fuel view in observation (F-05), dry-pause alerts that do not name the recovery tool (F-06), plus three low-severity consistency gaps. Full-year seed 1 ends at ~$211.8k NAV with ~$45.9k cash (≈-$54k from the $100k start) and zero fuel postings when the agent never fuels; buying bulk diesel is NAV-neutral (cash→inventory). Fuel logistics are real but are not the profit lever — the baseline loss is fixed-cost/yield driven, which is outside this prompt's scope.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| F-01 | CRITICAL | NEW | Two fuel orders in one tick produce duplicate `FUEL-<machine>-<tick>` scheduled IDs; next tick throws `state contains duplicate scheduled item IDs`. |
| F-02 | HIGH | NEW | Parallel fuel cost tracks: scheduler `$12/h` `fuel` posting plus purchase-time `fuel_expense`; bulk discounts do not reduce work-order fuel cost. |
| F-03 | HIGH | NEW | Fuel supply shock (1.5x price, 60% rationing) is catalogued and reported but never applied by `refuel` or `deliverDueFuel`. |
| F-04 | MEDIUM | NEW (also still-open cross-persona) | `FUEL_TANK_RESERVE_L = 5` is a dead constant; burn drains tanks to 0, no reserve floor or warning. |
| F-05 | MEDIUM | NEW | `buildObservation` carries no tank levels, burn forecast, or fuel-shock warning; agent must guess to call `get_machinery_status`/`get_inventory`/`get_supply_shocks`. |
| F-06 | MEDIUM | NEW | Dry-tank stall alert is a bare reason string; `resume_work_order` refuses it, with no hint to `refuel` then `activate_work_order`. |
| F-07 | LOW | NEW (also still-open cross-persona) | Funds checks use undiscounted gross while the actual debit is discounted. |
| F-08 | LOW | NEW | No delivery-timing argument; all yard orders arrive next morning. |
| F-09 | LOW | NEW | Hardcoded 120c/L ignores catalog base price (118c/L), macro coupling, and quote adjustments. |
| F-10 | INFO | NEW | Full-year seed-1 profit is not fuel-driven; bulk buys are NAV-neutral and stockouts only stall work. |
| F-11 | LOW | NEW | `refuelTank` helper is dead; the live fill logic is duplicated inline in the tool. |

No v1/v2 findings exist for this scenario, so there are no FIXED statuses. F-04, F-07 corroborate still-open cross-persona items recorded in `lat.md/agent-readiness.md`.

## Document map

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Bulk tiers](stage-2-bulk-tiers.md)
- [Stage 3 - Yard tank](stage-3-yard-tank.md)
- [Stage 4 - Delivery](stage-4-delivery.md)
- [Stage 5 - Burn accounting](stage-5-burn-accounting.md)
- [Stage 6 - Shock cover](stage-6-shock-cover.md)
- [Stage 7 - Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **CRITICAL**: crashes the run or blocks the persona's core loop outright.
- **HIGH**: mechanic is cosmetic/mispriced; the persona's edge cannot change the dominant outcome.
- **MEDIUM**: material information or control gap that forces guesswork or leaves a documented guarantee unimplemented.
- **LOW**: inconsistency, unexpressible nuance, or dead code with limited player impact.
- **INFO**: context finding, no defect claimed.
