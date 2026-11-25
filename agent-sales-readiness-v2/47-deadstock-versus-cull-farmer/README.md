# Deadstock-versus-cull farmer — agentic readiness audit (v2)

This folder audits FarmBench for agentic readiness under one narrow sales/valuation lens: **deadstock is a disposal/compliance path, while only a live cull is a real sale**. The persona handles a mortality event, tracks the disposal deadline and compliance state, then sells a healthy cull through the public tool, checking that deadstock yields no phantom revenue and that the cull alone settles cash. Every mechanic is treated as suspect until a live caller and a real cash, receivable, NAV or buyer-standing effect are traced. No live model provider was invoked.

## Scope and method

- Grounded in `README.md` plus the non-test `lat.md` docs named by the prompt ([[lat.md/environmental-systems#Waste handling]], [[lat.md/livestock#Herds]], [[lat.md/compliance-trade#Compliance filings]]) and core docs [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels#Direct channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains#Products, markets, and finance]], [[lat.md/tool-catalog#Field and animals]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Phase clock]].
- Traced every section-4 symbol to its definition and ALL callers: `deadStockDeadlineHours`, `deadStockConditionSeverity`, `deadStockCompliance`, `disposalClock`, `staleDisposalClock`, `advanceDisposalCompounding`, `wasteDutyCostCents`, `saleGateForHerd`, `parseAnimalScope`, `sellLivestock`, `cullQuoteForHerd`, `cullPriceCurve`, `recordSaleReputation`, `buildObservation`, the schema fallbacks and the dispatcher routes.
- Runtime probe: one fixed-seed `--seed 1` dispatcher/driver probe was attempted and blocked by injected `Input/output error` on the `bun` executable and `src/**` imports after several retries. **No runtime result is claimed.** Findings rest on source-verified caller chains plus the committed `docs/reference/scripted-year-baseline.json` and its `mechanicScenarios`. The limitation is recorded as F-09.

## Verdict

**Partially ready.** The two biggest v1 gaps are now fixed: `saleGateForHerd` rejects a scoped dead id with a registered `DEADSTOCK_NOT_SALEABLE` code before any cash posting, and a live cull sale settles real cash with an engine-derived `cullPriceCurve` quote, state-derived cull class, caller-price rejection and `recordSaleReputation`. The most important remaining gap is that the **published 24–72 h severity-scaled disposal deadline is not enforced at the live `husbandry_task dispose` path** — the only production `disposalClock` caller omits health/disease severity, so the standard-ruleset fine always uses the 48 h midpoint; the state-derived deadline is observation-only while autonomous compounding is gated off in `standard`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Deadstock deadline, cull candidacy and standstill now surface in `sales` slices and herd projection. |
| 2. Deadstock clock | [stage-2-deadstock-clock.md](stage-2-deadstock-clock.md) | Severity helper is live in observation/night compounding, but the live disposal fine uses the 48 h midpoint. |
| 3. Compliance gate | [stage-3-compliance-gate.md](stage-3-compliance-gate.md) | Late disposal is a real 15,000¢ fine + health hit; standalone 22,000¢ dead-stock duty has no production caller. |
| 4. Disposal path | [stage-4-disposal-path.md](stage-4-disposal-path.md) | `husbandry_task dispose` charges 1,500¢/5,000¢ and fines; no revenue is posted for a carcass. |
| 5. Cull path | [stage-5-cull-path.md](stage-5-cull-path.md) | `sellLivestock` gates standstill/quarantine/withdrawal and prices via state-derived cull class + curve. |
| 6. Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) | Engine quote authoritative; caller prices reported as `ignoredArgs`; cullClass/monthsLate now in the advertised schema. |
| 7. Negative test | [stage-7-negative-test.md](stage-7-negative-test.md) | Deadstock is explicitly rejected with a registered code before cash; `animalIds` is absent from the advertised schema. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/NAV/standing settle for real; a cull scenario is published, but it uses `cull_livestock`, and baseline prose drifted. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- `deadStockDeadlineHours`/`deadStockCompliance` (`src/farmbench/engine/waste-system.ts:167-187`) implement the 24–72 h window; `deadStockConditionSeverity` (`:149-167`) derives severity from health/disease. [[lat.md/environmental-systems#Waste handling]]
- `disposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1002-1054`) accepts optional health/disease/condition severity but its **only** production caller is `animal-care.ts:381`, which passes none; the 0.5 midpoint is hardwired at `:1035-1042`.
- `staleDisposalClock` (`livestock-husbandry.ts:1094-1113`) does derive severity from state; its consumer `advanceDisposalCompounding` (`:1152-1232`) is wired into Finance Night (`src/farmbench/engine/finance/lifecycle-night.ts:11,41`) but returns state unchanged unless `rulesetId === 'realism_v1'` or `extendedSystems.enableDisposalCompounding === true` (`:1157-1162`) — no source assigns the latter.
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1287-1362`) now returns `DEADSTOCK_NOT_SALEABLE` for scoped dead individuals (`:1312-1330`); `parseAnimalScope` (`:732-806`) rejects dead ids at `:793-801`.
- `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:1255-1553`) checks the gate at `:1389-1405` and again `:1421-1438`, posts cash at `:1480-1513`, and calls `recordSaleReputation(state,'livestock_buyer',netRevenueCents)` at `:1525-1535`.
- `cullQuoteForHerd` (`:1213-1244`) and `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1094-1124`) price live culls; `cullQuoteForHerd` has one caller (`:1290`) and is not exposed as a read tool.
- `manage_livestock`'s advertised fallback schema now includes `cullClass`, `monthsLate`, `head`, `headCount` and `transportCondition` (`input-schema-fallbacks.json#tools.manage_livestock`) but **not** `animalIds` (present only in broad `all` validation keys); [[lat.md/tool-domains#Schema fallbacks]].
- `docs/reference/scripted-year-baseline.json` publishes a `livestock_cull_auction` mechanic scenario (`profitCents:-684`, `ledgerBalanced:true`) driven by `cull_livestock` (`src/farmbench/runner/scripted.ts:1127-1138`), not by `sellLivestock`. The main-year figures (−470,673 / +883,993 / +1,511,275¢) differ from the prose in `README.md:3` and [[lat.md/validity-evidence#Baselines]].
