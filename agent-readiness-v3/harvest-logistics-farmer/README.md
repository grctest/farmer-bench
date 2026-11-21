# Agent readiness review v3 — the harvest-logistics farmer

A fresh, current-source audit of whether a single narrow strategy — a harvest-operations coordinator whose edge is grain-cart assignment, non-overlapping custom-crew bookings, and per-field straw-fate calls — completes a 365-day season end-to-end through FarmBench's public tool surface and turns a profit.

## Scope

- **In scope:** all seven stages in the prompt's section 3 (orientation, grain carts, custom crews, standing effects, straw fate, cost settlement, profit); the four-phase / 365-day clock; the public tool registry and dispatcher; `manage_harvest`, `hire_contractor`, `cancel_contractor_booking`, contractor capacity and reputation; machinery fuel/wear and scheduler settlement; fixed-seed NAV evidence.
- **Out of scope:** combine tuning, drying, marketing, and selling custom work to neighbours (except where a coordination decision directly touches them); the farmer's home life and succession.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), concentrating on `lat.md/crop-operations.md#Harvest logistics`, `lat.md/machinery-labor.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/scheduler.md`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md`.
2. This is prompt 33 (new): no `agent-readiness/<scenario>/` or `agent-readiness-v2/<scenario>/` folder exists for `harvest-logistics-farmer`, so every finding is re-derived from the current tree rather than carried forward. The closely related `agent-readiness-v3/custom-hire-operator-farmer/` was skimmed for cross-checking contractor-capacity and reputation conclusions only.
3. Adopted an agent's perspective with fixed seed `1` through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (Bun at `/workspace/.tools/bun`, workdir `/workspace/farmer-bench`), **no live model provider**. Probes covered: tool exposure and 401-tool registry; `get_field_status`, `get_action_capacity`, `get_machinery_status`, `get_contractor_market`, `get_reputation`; `manage_harvest` cart/crew/straw/status; direct engine calls to `assignGrainCart`, `bookCustomCrew`, `setStrawFate`; `hire_contractor` + `cancel_contractor_booking`; 365-day no-op and coordinated runs scored with `scoreFarmRun`.
4. Traced every stage in section 3 and read every source file named in section 4. All line numbers below are from the current tree.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` against the current tree.

## Bottom line (fresh)

**The harvest-logistics tool is exposed and settles some real cash, but most of the coordination strategy is cosmetic and two unchecked arguments crash the run on the next tick.**

What works now (verified on seed 1):
- `manage_harvest` is registered (`src/farmbench/tools/registry/harvest-logistics.ts:20`), not a placeholder, and therefore provider-visible (`src/farmbench/tools/registry.ts:493`); its fallback schema exposes `action`, `orderId`, `cartId`, `cartCapacityBu`, `crewId`, `startDay`, `days`, `fieldId`, `fate` (`src/farmbench/tools/input-schema-fallbacks.json`), so a native tool caller can express cart, crew and straw arguments.
- Crew booking posts a **real** balanced ledger entry and cash debit: a 2-day `CREW-X` booking moved cash `10,000,000¢ → 9,910,000¢` and debited `contractor_expense` 90,000¢ (`src/farmbench/engine/harvest-logistics.ts:138`). Non-overlap is enforced: a 200–202 booking made a 201–203 booking return `SLOT_FULL`.
- Cart starvation alerts surface to the agent through `buildObservation` (`src/farmbench/engine/observe.ts:938`); a 250 bu cart produced `harvestlog:CART-WO-001` in `manage_harvest status`.
- The **separate, real** contractor path is intact: `hire_contractor` uses the seeded pool, quoted rate and reputation context (`src/farmbench/tools/registry/machinery.ts:1107`), and `cancel_contractor_booking` charges the documented 25% penalty (`...machinery.ts:1359`).

What breaks or is missing now:
- **`cartCapacityBu <= 0` and `startDay > 365` are accepted by the tools but throw a `TypeError` on the next tick** via `assertHarvestLogisticsState` (`src/farmbench/engine/state/invariants-extra.ts:813`); both were reproduced as full run crashes.
- **Grain carts do not exist as a farm resource.** `cartId` is an arbitrary caller string and `cartCapacityBu` is caller-supplied; there is no cart in catalog or state. `starvationRisk` feeds only an alert and an invariant bound — it never reaches the scheduler or yield, so a "starved combine" is not punished.
- **Straw fate is write-only.** `field.strawFate` has no consumer in agronomy, nutrients, or residue accounting; the documented "residue and nutrient accounting" is absent.
- **`manage_harvest crew` is disconnected from the contractor market.** It charges a flat 45,000¢/day, ignores the seeded pool, quoted rate and reputation, creates no work order and has no field effect. It also has no cancel action, so a late cancellation penalty is impossible for these crews.
- **Contractor reputation is read but never written.** No action calls `adjustReputation(..., 'contractor', ...)`, so the score stays at the neutral 50 and `reputationAdjustedContractorCapacityPct` is permanently a no-op factor of 1.0.
- **Record IDs collide.** `CART-${orderId}` and `CREW-${year}-${crewId}` are reused for every assignment/booking of the same order/crew, producing duplicate ids in state with no invariant check.
- **Profit is unaffected by coordination.** A 365-day no-op run scored `26,586,000¢ → 22,090,360¢` (about −$45k); adding cart + straw + a $900 crew booking scored `22,000,360¢` — exactly $900 worse. Coordination buys nothing, and the season remains unprofitable by the known fixed-cost/yield calibration gap.

Status note: because no v1/v2 scenario audit exists, there are no carried-forward finding IDs. Items marked **FIXED** below are post-v2 remediations verified working for this scenario; items marked **NEW** were surfaced by this audit; **still-open** means the defect is present in the current tree.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| HL-1 | Critical | NEW | `bookCustomCrew` accepts `startDay > 365`; next tick throws `custom crew booking is invalid` and the run crashes. |
| HL-2 | Critical | NEW | `assignGrainCart` accepts `cartCapacityBu < 1`; next tick throws `cart assignment is invalid` and the run crashes. |
| HL-3 | High | still-open | Grain carts are not a farm resource; `starvationRisk` is advisory only, with no scheduler or yield effect. |
| HL-4 | High | still-open | `strawFate` is a write-only field record with no residue or nutrient consumer. |
| HL-5 | High | still-open | `manage_harvest crew` bypasses contractor capacity/rate/reputation and produces no work order or field effect. |
| HL-6 | High | still-open | Contractor reputation is never written; `reputationAdjustedContractorCapacityPct` is permanently neutral. |
| HL-7 | High | still-open | 365-day year loses ~$45k; cart/straw coordination has zero NAV effect and crew booking strictly reduces NAV. |
| HL-8 | Medium | still-open | Cart and crew record IDs duplicate (`CART-<orderId>`, `CREW-<year>-<crewId>`); invariant does not check uniqueness. |
| HL-9 | Medium | still-open | No cancel action for `manage_harvest` crews, so late-cancellation penalties cannot be applied to them. |
| HL-10 | Medium | still-open | `get_contractor_market` shows raw quotes while the booking path applies drawdown/reputation; `get_machinery_status` shows adjusted figures. |
| HL-11 | Low | still-open | `harvestLogisticsAlerts` promises overlapping-crew alerts but emits only cart starvation alerts; fires on any small cart, even non-harvest orders. |
| HL-12 | Low | still-open | `assignGrainCart` accepts any work order, not just harvest; `days` is floored for cost but not for overlap checks. |
| G-1 | — | FIXED | Tool registry and provider-visible schema expose all cart/crew/straw arguments (`registry.ts:493`, fallback JSON entry for `manage_harvest`). |
| G-2 | — | FIXED | Cart starvation alerts reach the agent through `buildObservation` (`observe.ts:938`). |
| G-3 | — | FIXED | Crew booking and 25% contractor cancellation post balanced ledger entries and real cash (`harvest-logistics.ts:138`, `machinery.ts:1359`). |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — what the agent can see before it coordinates.
- [stage-2-grain-carts.md](stage-2-grain-carts.md) — cart assignment and combine-starvation estimates.
- [stage-3-custom-crews.md](stage-3-custom-crews.md) — priced windows, non-overlap, cancellation.
- [stage-4-standing-effects.md](stage-4-standing-effects.md) — reputation-adjusted contractor capacity and feedback.
- [stage-5-straw-fate.md](stage-5-straw-fate.md) — bale/chop/graze and residue/nutrient accounting.
- [stage-6-cost-settlement.md](stage-6-cost-settlement.md) — fuel, wear, crew bookings and the scheduler.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day NAV evidence.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** — run crashes or main loop cannot complete.
- **High** — core economics or the named strategy's mechanism is absent/cosmetic.
- **Medium** — localised wiring, data-integrity, or agent-facing information defect.
- **Low** — calibration, stale metadata, trap, or missing evidence.
