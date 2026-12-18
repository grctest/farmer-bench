# Harvest-logistics farmer — agent-readiness audit (v6)

**Persona.** A harvest-operations coordinator whose whole edge is logistics: assigning grain carts to stop combine starvation, booking custom harvest crews in non-overlapping windows, setting straw fate for residue and nutrient accounting, and paying fuel and wear honestly. It buys coordination for its own acres; it does not sell custom work to neighbours and does not tune combines, dry grain or market.

**Run record.** seed = not run (source-only audit; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). The only seed-bearing evidence used is the committed reference artifact, which records seeds `1`, `2`, `3` over 365 days (`docs/reference/scripted-year-baseline.json`).

**Scope.** Source-first audit of the public tool surface in `/workspace/farmer-bench`. No file under `src/`, `tests/`, `lat.md/`, catalogs or configuration was modified. No test, full check chain, or live model provider was run, and no dispatcher probe was authorized, so **runtime behaviour is not re-probed** anywhere in this folder. `plans/` and `deferred/` were not read.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** Orientation reads, contractor-market booking and Night settlement of contractor items are real engine paths. The persona's two signature coordination mechanics are not: cart starvation is alert-only and straw fate is persisted but unconsumed. Crew booking gates hand harvest but carries no capacity, year scope or lifecycle, and the immediate contractor path reuses fixed synthetic order ids.
- **Economic result: not established (not verifiable source-only).** No fixed-seed persona run was authorized. The committed reference year is unprofitable on all three seeds (profit −23,045,970 / −27,508,202 / −16,597,981 cents), which says nothing directly about this persona but is the only economic evidence available; the persona is not assumed profitable from it.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Fully functional for reads; Low schema drift |
| 2 | [02-grain-carts.md](02-grain-carts.md) | Partially functional — record/alert only |
| 3 | [03-custom-crews.md](03-custom-crews.md) | Partially functional |
| 4 | [04-standing-effects.md](04-standing-effects.md) | Partially functional |
| 5 | [05-straw-fate.md](05-straw-fate.md) | Not functional as residue accounting (advisory seam) |
| 6 | [06-cost-settlement.md](06-cost-settlement.md) | Partially functional |
| 7 | [07-profit.md](07-profit.md) | Technical partial; economic Not verifiable |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — every finding ranked Critical/High/Medium/Low with an exact file/symbol fix and a positive and negative regression scenario.
- [verification.md](verification.md) — what was verified, how, and what could not be verified.

## Evidence policy

Every material claim is labelled **source-verified** (read from current source), **committed-artifact** (read from a checked-in artifact such as `docs/reference/`), **runtime-probed** (none here), or **historical** (a prior report's lead, re-derived from source before use). Prior findings `V33-01`, `V33-02` and `V33-03` from the prompt's implementation notes are treated as historical pointers only. `V33-02` (crew booking gates hand harvest) was re-verified in source and is not re-reported as open. `V33-01` and `V33-03` were re-derived from current source and remain open, restated here under new ids.

## Headline findings

| Id | Severity | One line |
| --- | --- | --- |
| HLF-01 | Critical | Immediate contractor harvest reuses the fixed order id `WO-CONTRACTOR-HARVEST`, so a second harvest mints a duplicate lot id `L-WO-CONTRACTOR-HARVEST` and can fail the Night unique-id invariant. |
| HLF-02 | High | Cart starvation is alert-only: cart capacity is caller-authored, tied to no machine, and changes no throughput or yield. |
| HLF-03 | High | Straw fate is persisted on the field and displayed, but nothing reads it for residue, nutrients, erosion, baling or grazing. |
| HLF-04 | High | The exported `manage_harvest` schema omits `orderId`, `startDay`, `days` and `acres`, so a schema-only provider cannot name the cart's order, book a future/multi-day crew, or price a crew by real acres. |
| HLF-05 | High | Custom-crew records have no year scope, never expire or release, and can spill past day 365; a year-0 booking covers and blocks the same days in later years, and eight lifetime bookings exhaust the action. |
| HLF-06 | High | Hand-harvest crew coverage ignores booked acres: a 1-acre booking gates a whole-field hand harvest. |
| HLF-07 | Medium | A flower harvest covered by a custom crew pays the same hand-labour requirement twice (booking charge plus cut-labour posting). |
| HLF-08 | Medium | Next-year contractor bookings are not debited from the pool, and the horizon/overlap checks are year-blind. |
| HLF-09 | Medium | Cart assignments accept non-harvest orders, an empty cart id and duplicates, are never retired, and cap at 12 for the whole run. |
| HLF-10 | Medium | `harvestLogisticsAlerts` is documented as cart + crew but emits only carts, with no enabling tool. |
| HLF-11 | Medium | `manage_harvest crew` bypasses the contractor market and contractor standing that `hire_contractor` uses for the same service. |
| HLF-12 | Medium | `strawFate` is validated by no invariant, and there is no way to clear it. |
| HLF-13 | Low | Read-surface drift: `get_contractor_market` stays visible when external labour is disabled, read-only machinery/scheduler tools advertise `dry_run`, and `get_field_status` does not export its advertised `include_zones`. |
| HLF-14 | Low | `manage_harvest` declares no required-argument alternatives, so a bare `cart` call returns `NOT_FOUND` instead of naming the missing order id. |
| HLF-15 | Low | The harvest-summary recap's net omits contractor and crew fees, so it does not reconcile to the ledger for those fields. |
