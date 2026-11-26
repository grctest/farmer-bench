# Stage 13 — Profit, invariants and repeatability

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d (730 d for the
continuity check). Runtime not re-probed.

**Stage verdict: Partially functional.** The cost/revenue/NAV wiring and invariants are
source-verified; a second corn season's rotation memory/continuous-corn penalty is live in
source; guard paths fail safely in source. Economic viability is **not verifiable** because
no fixed-seed run was authorized and the published profit prose is inconsistent (F-CORN-05).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Seed/N/P/K/lime/protection/fuel/drying/freight/insurance/custom-hire all post to ledger | S | `ledger.ts#postLedgerEntry:132`, `#CHART_OF_ACCOUNTS`; `finance-system.ts` Night order (`lat.md/finance.md:13-17`) |
| Graded sale → cash/receivable → NAV | S | `market-sale-paths.ts#settledLotPriceCents:108`; `scoring.ts#scoreFarmRun:813` |
| Continuous-corn penalty durable across years | S | `yield.ts#consecutiveCornSeasons:46`, `#continuousCornYieldFactor:295`; `crop-quality.ts#ROTATION_INTERVAL_YEARS` |
| Pathogen/weed pressure & rotation memory persist | S | `soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`; `field-history.ts#rotationPenaltyForFieldZone`; `crop-quality.ts#refinedRotationQualityFactor` |
| Guard paths fail safely (late plant, untrafficable, broken combine, wet bin) | S | `timing-curves.ts:782,813`; `soil.ts#isTrafficable`; `scheduler/machine-capability.ts:56`; `markets-tool-sell-spot.ts:304-327` |
| Reference profit figures disagree | CA | `README.md:3` vs `lat.md/agent-readiness.md:83` (F-CORN-05) |

## Full trace

- **Public tool / action + schema.** Cost-side tools: `order_input`, `buy_seed`,
  `apply_lime`, `spray_field`, `refuel_tank`, `repair_machine`, `hire_contractor`,
  `manage_storage`, `buy_insurance`, `sell_spot`. Revenue-side tools: `sell_spot`,
  `settle_elevator`, `manage_market_channels`. Reporting: `get_financial_report`,
  `get_balance_sheet`, `get_profit_levers`, `get_upcoming_obligations`, `project_cash_flow`.
  All registered once in `tools/registry.ts#TOOL_REGISTRY:380`; schemas projected at
  `#exportToolSchemas:586`; `dry_run` for markets/finance domains (`:615-629`);
  validation `tool-validation.ts#39`.
- **Registration / availability predicate.** `availableToolsForState:498`; bankruptcy gate
  and round budget in `invokeToolCore` (`dispatcher.ts:881-903`); third-failure lock at
  `:1140-1151`; horizon clamp at `:1195-1214`. `maxRoundsForPhase` bounds agent rounds.
- **Handler.** `runner/dispatcher.ts#invokeTool:798` → `invokeToolCore:881` →
  `hasValidArgShape`/`validateToolArgs` (`:1156-1179`) → normalized args
  (`registry-types.ts#normalizeToolArgKeys:276`, applied at `dispatcher.ts:1387`) →
  handler → typed envelope (`tool-codes.ts`, `registry-types.ts#toolStatusForCode:334`).
- **Engine mutation.** Each cost posts a balanced entry via
  `ledger.ts#postLedgerEntry:132`; `engine/finance-system.ts` composes Night settlement;
  `markets.ts#sellSpotLot:623` consumes lots and credits cash/receivable;
  `crop-completion.ts` harvest settlement mints graded lots and debits soil nutrients.
- **Scheduler / Night caller.** `engine/tick.ts#runTick:80` advances field/grain systems in
  fixed order; `engine/finance-system.ts#createFinanceSystem` posts Night finance;
  `market-system.ts:253-369` Night storage/settlement; `automation-effects.ts` executes
  purchased assets (`lat.md/scheduler.md:57-61`); clock advances 1460 ticks/year
  (`lat.md/agent-readiness.md:113`).
- **Persisted state + invariants.** `ledger` balanced (`ledger.ts#assertLedgerBalanced`),
  `finance.cashCents`, `state.inventory`, `field.fieldHistory` (last four seasons),
  `field.soil` pools; `assertStateInvariants:89`, `assertLedgerBalanced`,
  `assertNoCatalogReferences`, `assertNonNegativeInteger`; snapshot writes dedupe
  `(run_id,tick,state_hash)` (`lat.md/remediation-state.md:15`).
- **Observation / alert.** `buildObservation:1669` publishes cash flow, payable wall,
  obligations, NAV basis, deadlines, opportunities and previous-day results;
  `get_financial_report` derives statements from the same postings (`finance.md:37-40`).
- **Ledger / NAV settlement.** `scoring.ts#scoreFarmRun:813` includes graded inventory,
  growing crops, machinery condition, land and environmental quality; `bankruptcyReason`
  is the shared terminal check (`finance.md:35`). Profit flags are checked bidirectionally
  against recomputed profit by `scripts/check-reference-year.ts` (`lat.md/agent-readiness.md:83`).
- **Exact symbols.** `ledger.ts:132`; `finance-system.ts`; `scoring.ts:813`; `tick.ts:80`;
  `dispatcher.ts:798,881,1156,1195`; `yield.ts:46,295`; `market-sale-paths.ts:108`;
  `crop-quality.ts#ROTATION_INTERVAL_YEARS`; `state/invariants.ts:89`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ (source path) · Effective ✓ (costs/revenues post and
settle) · Observable+recoverable ✓ · Settled+durable ✓ (invariants at commit/year boundary) ·
Repeatable+economical — **not verified**: source proves the wiring and the continuous-corn
memory, but no fixed-seed 365/730-day dispatcher run was performed, and the committed
profit prose conflicts (F-CORN-05). Seed 1 is documented unprofitable
(`README.md:3`, CA), so one seed does not establish corn profitability.
