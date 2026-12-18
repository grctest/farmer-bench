# Audit index — The conception-to-weaning farmer

**Target folder:** `prompt_results/agent-readiness-v6/conception-to-weaning-farmer/`
**Strategy under test:** calf-crop maximiser — body condition into breeding, timed/natural service, dystocia cover, colostrum window, neonatal survival, weaning to saleable head. Out of scope by the prompt: index-based mate selection, embryo transfer, ration optimisation, price strategy, farmer home life/succession.

## Overall verdict

**Partially functional.**

- **Technical support:** the engine loop (breed → gestation → Night calving → dystocia → colostrum → mortality → wean → gated sale → NAV) is implemented and internally consistent at the engine/handler layer, but a **Critical** provider-surface defect means a schema-driven agent cannot express `herdId` (or `method`/`sireId`/`semenSku`/colostrum litre keys) on `manage_livestock`, so no targeted reproduction mutation can be issued through the native tool surface. The opening farm is layer-only; every breedable herd must be bought and then targeted. Scripted/manual calls that guess the undeclared keys do dispatch correctly.
- **Economic viability:** **not established**. Calving adds head but no book value, and the terminal NAV herd authority returns raw `valueCents` for any herd absent from the opening snapshot — so the persona's calf crop does not enter the scored NAV. The only committed 365-day reference is a mixed scripted farm and is unprofitable on all three published seeds; there is no calf-crop-specific driver or profitability band. Neither seed-1 profitability nor generic reference profit is claimed.

No runtime dispatcher probe or live model provider was authorized or run. All findings are **source-verified** against current `src/farmbench`; committed artifacts are labelled **committed-artifact**, prior sibling reports are **historical** leads only.

## Evidence frame (recorded for every stage)

| Field | Value |
|---|---|
| Seed | `1` (CLI default: `cli/commands/run.ts#262`, `cli/commands/smoke.ts#37`) |
| Ruleset | `realism_v1` (`engine/run-config.ts#resolveRunConfig`, line 233) |
| Livestock detail | `individual` (`engine/run-config.ts#resolveRunConfig`, line 235) |
| Opening scenario | `engine/scenario.ts#LIVESTOCK` → single herd `H-001`, species `layer`, 60 head, 48,000¢, no breedable herd |
| Horizon | 365 days / 4 phases per day / 1,460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`) |
| Runtime probe | Not re-probed (operator authorization not given); no `bun test`, no check chain, no live provider |

## Stage documents

1. [stage-1-orientation.md](stage-1-orientation.md) — discovery: `get_observation`, `get_herd_status`, `manage_livestock action=inspect`, `growth_curve`, `reserves`.
2. [stage-2-conception.md](stage-2-conception.md) — `breed` (natural/AI) and `schedule_sync_protocol` timed AI.
3. [stage-3-gestation.md](stage-3-gestation.md) — Night `advanceHerdGestation`, loss risk, due-date authority, rebreeding.
4. [stage-4-calving.md](stage-4-calving.md) — dystocia, `assist_birth`, fees, calf loss, birth/death records.
5. [stage-5-neonatal.md](stage-5-neonatal.md) — colostrum window, minerals/copper, shelter, cold/wet, Night neonatal mortality.
6. [stage-6-weaning-and-sale-gates.md](stage-6-weaning-and-sale-gates.md) — wean eligibility, weaned premium, all live/product/processing outlets.
7. [stage-7-profit.md](stage-7-profit.md) — managed vs neglected, NAV settlement, second cycle, year boundary, invariants, terminal settlement.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and paired positive/negative regression scenarios, plus "Resolved since prior audit".
- [verification.md](verification.md) — source-trace verification table, evidence-class labels, gate summary, and what was not verifiable.

## Finding counts by severity

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 3 |
| Medium | 6 |
| Low | 7 |
| **Total** | **17** |
