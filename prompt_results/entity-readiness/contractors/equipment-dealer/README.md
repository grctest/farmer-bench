# Equipment dealer — individual-entity readiness audit

Standalone source-first audit of the `equipment_dealer` advice-and-sales counterparty in FarmBench. Scope is exactly the dealer: its published advice source, the advice/quote surface, new/used machine acquisition with lead times, factory options and calibration, repair quotes, auction/relist fees, and the 800 bps / 365-day equipment loan. Everything else is in scope only where a dealer interaction directly depends on it.

## Verdicts

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** (source-only audit; no dispatcher/native provider probe, no fixed-seed 365-day run) |

No runtime success is claimed. Source arithmetic establishes a real lead-time queue, real ledger/NAV settlement, and at least one harness-crash path; it cannot prove a dispatcher call succeeds or that the counterparty is profitable in a season.

## Findings

Critical 1 · High 4 · Medium 6 · Low 3 (14 total). See [findings-and-fixes.md](findings-and-fixes.md) for ranked IDs, exact fix symbols, and positive/negative regression scenarios.

## Evidence contract

- **Persona / evidence parameters (recorded, not executed):** seed `equipment-dealer-audit-2026` (fixed), ruleset `standard` (`engine/run-config.ts`), opening scenario `standard` / canonical `buildStartingState` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days / 4 phases per day / 1460 ticks (`engine/clock.ts`, `engine/tick.ts#runTick`). No runtime evidence was produced with these parameters; they are the recorded frame for source-derived arithmetic.
- **Source-first:** current `src/` was traced before consulting any prior audit. Prior reports were not used to establish status.
- **Labels used in this folder:** `source-verified` (read from current source/catalog), `committed-artifact` (dated doc/reference artifact, not proof of today's behavior), `runtime-probed` (none in this audit — dispatcher probes were not authorized), `historical` (prior-audit claim, never used as status).
- **Not run:** `bun test`, the full `bun run check` chain, live providers, and dispatcher probes. No `bun`/CLI command was executed against the simulation.

## Stage index

| Stage | Document | Gate result |
|---|---|---|
| 1 Identity, service ID, discovery | [stage-1-identity-service-id-discovery.md](stage-1-identity-service-id-discovery.md) | Partially functional |
| 2 What it does vs. what it records | [stage-2-effective-action-vs-record.md](stage-2-effective-action-vs-record.md) | Partially functional |
| 3 Best time to engage | [stage-3-best-time-to-engage.md](stage-3-best-time-to-engage.md) | Not functional |
| 4 Worst time / lead-time consequences | [stage-4-worst-time-and-lead-time.md](stage-4-worst-time-and-lead-time.md) | Partially functional |
| 5 Booking, lead time, capacity | [stage-5-booking-lead-time-capacity.md](stage-5-booking-lead-time-capacity.md) | Partially functional |
| 6 Pricing, fees, reputation | [stage-6-pricing-and-reputation.md](stage-6-pricing-and-reputation.md) | Partially functional |
| 7 Service quality and gates | [stage-7-service-quality-and-gates.md](stage-7-service-quality-and-gates.md) | Partially functional |
| 8 Cancellation, penalties, failures | [stage-8-cancellation-and-failures.md](stage-8-cancellation-and-failures.md) | Partially functional |
| 9 Interaction with fields/herds/machines/staff | [stage-9-interaction-with-farm-systems.md](stage-9-interaction-with-farm-systems.md) | Fully functional (with discovery caveat) |
| 10 Settlement, ledger, NAV | [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | Fully functional |
| 11 Standing and reputation | [stage-11-standing-and-reputation.md](stage-11-standing-and-reputation.md) | Fully functional (standing-neutral by design) |
| 12 Profit and repeatability | [stage-12-profit-and-repeatability.md](stage-12-profit-and-repeatability.md) | Partially functional / economic not verifiable |
| 13 Invariants, guards, 365-day durability | [stage-13-invariants-and-365-day-durability.md](stage-13-invariants-and-365-day-durability.md) | Partially functional (ED-01 crash path) |

## Gate definitions applied

Exposed; Reachable; Executed; Effective; Observable and recoverable; Settled and durable; Repeatable and economical. A helper, constant, state field, or notice with no live caller is not treated as an implemented loop.

## Source anchors (primary)

- `src/farmbench/engine/info-network.ts:48` `PUBLISHED_ADVICE_SOURCES`; `:297` `adviceObservation`; `:331` `adviceBiasScore`; `:339` `adviceConflictDiscount`; `:350` `adviceQualityMultiplier`
- `src/farmbench/tools/registry/info-advice.ts:44` `infoAdviceToolEntries` (`get_advice`)
- `src/farmbench/tools/registry/machinery.ts:180` `machineryToolEntries` (`buy_machine`, `sell_machine`, `lease_machine`)
- `src/farmbench/engine/machinery.ts:335` `USED_MACHINE_CONDITION`; `:348` `equipmentLeadTimeDays`; `:605` `dealerRepairQuoteCents`; `:1107` `AUCTION_COMMISSION_RATE`; `:1115` `AUCTION_RELIST_COST_CENTS`; `:1300` `auctionSettlement`
- `src/farmbench/engine/equipment-acquisition.ts:17` `buyMachine`; `:47` `sellMachine`
- `src/farmbench/engine/finance.ts:368` `issueTermLoan`
- `src/farmbench/engine/ledger.ts:132` `postLedgerEntry`; `src/farmbench/engine/effects.ts:104` `applyEffects`
- `src/farmbench/engine/tick.ts:80` `runTick`; `src/farmbench/engine/machinery-system.ts:843` `applyDeliveryNotices`
- `src/farmbench/engine/scoring.ts:813` `scoreFarmRun`; `:461` machinery NAV; `:501` term-loan debt
- `src/farmbench/engine/state/invariants.ts:89` `assertStateInvariants`
- `src/farmbench/tools/registry.ts:380` `TOOL_REGISTRY`; `:498` `availableToolsForState`; `:520` `providerVisibleTools`; `:586` `exportToolSchemas`
- `src/farmbench/runner/dispatcher.ts:775` `idempotencyKey`; `:798` `invokeTool`; `:1387` `normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts:39` `validateToolArgs`
