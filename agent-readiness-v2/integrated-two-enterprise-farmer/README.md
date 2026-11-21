# Agent readiness review v2 — the integrated two-enterprise farmer (cross-domain seams)

## Scope

This folder re-audits whether an AI agent can run **exactly two linked enterprises** through FarmBench's public tool surface over a full 365-day season. The question is not whether cattle, crops, or bees work alone — it is whether the **seams between two domains** carry feed, pollination, nutrients, work capacity, and cash end-to-end. The persona traces both a cattle + crop forage loop (`forage → herd → manure → fields → two sale lots`) and the parallel bee + crop pollination loop (`place → pollinationFactor → yield → honey → sale lot`). Household life, succession, retirement, a third enterprise, and deep managerial hierarchies are out of scope.

This is a genuine re-analysis. The v1 audit in `agent-readiness/integrated-two-enterprise-farmer/` was written before seven passes of fixes (see `agent-readiness/implementation-status.md` and `CHANGELOG.md`). Every finding below was re-derived from current source and fixed-seed probes; v1 line numbers were not trusted.

Separate from the generic `agent-readiness/` documents so fixed-seed runs do not clobber each other.

## Method

1. Read all non-test `lat.md/*.md` docs and the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`).
2. Read `agent-readiness/implementation-status.md`, `CHANGELOG.md`, and the v1 audit for reference only.
3. Verified current source at file/symbol level for every tool, engine seam, scheduler path, invariant, and sales path named in prompt section 4.
4. Ran fixed-seed (`seed: '1'`) probes through the public dispatcher (`createRun({ seed: '1' }) → createSession → invokeTool`), covering orientation, second-enterprise registration (feedlot/beef herd + apiary), forage→ration, bees→pollination, manure return, capacity, and lots. No live model provider was invoked.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (current state)

The two-enterprise loop is **substantially wired but not fully agent-ready or profitable at seed 1**. Most individual systems are real, non-stub implementations, and several v1 blockers are now FIXED:

- **Provider-visible argument schemas** now merge shared handler keys, so seam calls are expressible (IE-1 FIXED).
- **Capacity is state-derived** — `get_action_capacity` reports real machine slots from the delivered fleet and bought/hired kit raises them (IE-4 capacity half FIXED; probe showed `machines: 10`).
- **Per-product collect units**, **`process_livestock` cull/meat lots**, and **honey grade reaching sale cash** are all in place (IE-6 sale path FIXED; v1 IE-9 cull-lot gap FIXED).
- **Crop sale settles** now (implementation-status F2; default delivery enforcement is off — `src/farmbench/engine/market-system.ts:47-65`), and **observation opportunities/deadlines** are richer (IE-12 partial).
- **Night pass on owner-only farms**, **unique notice IDs**, and **quality clamps** close most invariant-crash paths (v1 IE-14 partial; v1 IE-11 partial).

What still breaks the loop, verified in current code:

- IE-2 (Critical): night automation effects are still discarded by the carry-over rebuild (`src/farmbench/engine/scheduler/index.ts:957,1015`).
- IE-3 (Critical): `beef_cow_calf` (and any beef-cow default) still has **no manure nutrient profile**; a seed-1 probe returned `UNSUPPORTED` with no soil change. The cattle→soil return seam is dead for beef cows.
- IE-5 (High): forage→ration remains a manual inventory lookup; `evaluateRation` is pure over `string[]`, and the cover-day constant is still 0.03 kg/head/day (~100x too small).
- IE-7 (High): pollination weather is still a binary rain switch, only five crops respond, and contract hives are excluded from on-farm yield.
- IE-4 remainder (High): work orders still carry no enterprise identity, livestock chores bypass the scheduler, and there is no domain-fair arbitration.
- IE-15 (NEW, Medium): `manage_livestock feed` mutates the herd's feed reserve but returns a hazard code (`SPECIES_CROSS_USE`) as the tool result, so the dispatcher reports failure for a committed mutation.

The published seed-1 reference year is still **unprofitable** (`profitCents: -5,549,834`; `docs/reference/scripted-year-baseline.json:16-24`), and the shipped scripted driver is crop + layer only — **no two-enterprise driver or baseline exists**, so "ends profitable" is not demonstrated for this persona.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IE-1 | Critical | FIXED | Provider fallback schemas now merge shared keys (`site`, `inventoryLotId`, `quantityKg`, etc.); seam args expressible |
| IE-2 | Critical | STILL-OPEN | Night automation state discarded by carry-over rebuild (`scheduler/index.ts:957,1015`) |
| IE-3 | Critical | STILL-OPEN | `beef_cow_calf` has no manure nutrient profile → `apply_manure` `UNSUPPORTED`, no soil change |
| IE-4a | High | FIXED | Capacity is state-derived (`capacityResourcesForState`); machine slots reported and grow with fleet/crew |
| IE-4b | High | STILL-OPEN | No enterprise identity on work orders; livestock chores bypass scheduler; no domain-fair arbitration |
| IE-5 | High | STILL-OPEN | Forage→ration is a manual inventory lookup; cover constant 0.03 kg/head/day |
| IE-6 | High | FIXED | Honey grade now reaches sale cash via `honeyQualityMultiplier` (harvest lot value still ignores grade, cosmetic) |
| IE-7 | High | STILL-OPEN | Pollination gated by binary rain switch; five crops; contract hives excluded from on-farm yield |
| IE-8 | High | PARTIAL | Crop sale now settles (FIXED); reference still unprofitable and no two-enterprise driver (STILL-OPEN) |
| IE-9 | Medium | STILL-OPEN | Compost returns no feedstock N/P/K, mispriced cost readout, manure export bypasses lots (cull-lot half FIXED) |
| IE-10 | Medium | STILL-OPEN | Trafficability consumed one tick before agronomy writes it |
| IE-11 | Medium | PARTIAL | Recovery alerts added; `autoResumeDecision` unwired, per-tick validation night-only, `predictedClearTick` no-op |
| IE-12 | Medium | PARTIAL | Opportunities/deadlines added; no `domains`/`capacity` block, work-order view omits arbitration fields |
| IE-13 | Medium | STILL-OPEN | Canonical opening still seeds a 60-head layer herd; no clean two-enterprise opening |
| IE-14 | Low | PARTIAL | Notice/quality/unit crashes fixed; dead intercrop N, dual hay economies, productId-blind storage remain |
| IE-15 | Medium (NEW) | STILL-OPEN | `manage_livestock feed` mutates state yet returns hazard code → failure envelope for a committed mutation |

Severity legend: **Critical** — the agent cannot express or complete the two-enterprise loop; **High** — the loop runs but a seam, arbitration path, or settlement is broken; **Medium** — correctness/legibility gaps that degrade decisions; **Low** — dead code or doc drift.

Status legend: **FIXED** — re-verified in current code/tests; **STILL-OPEN** — re-verified as broken; **PARTIAL** — some sub-items fixed, remainder listed in `findings-and-fixes.md`.

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — both domains in reads, alerts, active domains, capacity visibility |
| [stage-2-shared-input.md](stage-2-shared-input.md) | Shared input — hay into ration / hives into `pollinationFactor`; does the receiver read it? |
| [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) | Partner work — feeding, care, health, work orders and true shared capacity |
| [stage-4-return-flow.md](stage-4-return-flow.md) | Return flow — manure/compost → soil nutrients, honey → graded sale lot |
| [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | Work-order interaction — plant/harvest vs chores, carry-over, overdue, starvation |
| [stage-6-sales.md](stage-6-sales.md) | Sales — two outputs, two lots, independent cash settlement |
| [stage-7-profit-and-invariants.md](stage-7-profit-and-invariants.md) | Profit and invariants — full-season coexistence, fixed-seed outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked v1 statuses + NEW findings with exact file/symbol fixes |
