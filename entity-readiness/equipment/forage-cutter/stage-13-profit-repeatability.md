# Stage 13 — Profit, invariants and repeatability (fixed seed 3, standard, 365 days)

Verdict: **Not verifiable** under the audit contract. A source-only audit can show that the premium lever is unwired and that several costs settle, but it cannot prove a fixed-seed 365-day dispatcher run reaches terminal state or that the cutter is profitable. No dispatcher probe was authorized, and `bun test` / full `check` were not run.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Tools for the whole lifecycle are registered |
| Reachable | Pass | Default opening farm can buy/lease, cut, service and sell |
| Executed | Not verifiable | No runtime probe of a season path |
| Effective | Partial (source) | Costs settle; the 1.08 premium does not reach lot value |
| Observable + recoverable | Partial | Alerts exist; no runtime confirmation of recovery across a full season |
| Settled + durable | Partial (source) | NAV counts asset/proceeds once; year-boundary persistence not probed |
| Repeatable + economical | Not verifiable | No second-season run; no entity-specific profit measurement |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Cost ledger junctions | `registry/machinery.ts:463-483` (buy), `:741-758` (lease), `machinery-logistics.ts:751-767` (lay-up), `machinery-system.ts:1196-1213` (service), `machinery-repair.ts:236-262` (repair) | all post balanced `applyEffects` entries | source-verified |
| Diesel/attach/travel/parts costs | `machinery.ts:770-808`, `registry/machinery.ts:1344-1367` (contractor fuel), `machinery-repair.ts:193-196` | fuel, wear and part charges post to ledger | source-verified |
| Revenue lever unwired | `harvest.ts:377-408` | `FORAGE_EARLY_PREMIUM=1.08` has no live caller | source-verified |
| Rain/cover benefits | `forage.ts:304-333,476-495`; `crop-operations.ts:962-998` | rain lowers quality/price; cover N added to soil | source-verified |
| NAV single count | `scoring.ts:461-464,501-505` | machinery resale and cash/proceeds; term-loan debt subtracted | source-verified |
| Invariants | `invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertForageState`, `ledger.ts#assertLedgerBalanced` | run at commit/persistence boundaries (design) | source-verified + committed-artifact |
| Horizon | `dispatcher.ts:1198-1223` | `end_phase` blocked at `horizonEndAbsoluteDay`; 365-day horizon enforceable | source-verified |
| Reference profitability | `README.md:3-5`, `CHANGELOG.md:5,83` | 365-day scripted reference is profitable only on seed 3; not entity-specific | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Full lifecycle: `buy_machine`/`lease_machine` → `configure_machine`/`activate_work_order` → `manage_forage schedule/action` → `refuel`/`schedule_maintenance`/`repair_machine` → `lay_up_machine` → `sell_machine`/auction tools → `sell_forage`.
2. **Registration/availability.** All registered once; see stage docs 1–12.
3. **Handler.** Each handler posts through `applyEffects` or direct state updates; see per-stage traces.
4. **Engine mutation.** Condition/hours/quality/forage seam/inventory/ledger persist across ticks by construction.
5. **Scheduler/Night caller.** `runTick` runs agronomy then machinery/finance/labor domain passes; `advanceForageNight` and `runScheduledMaintenance` are Night-driven.
6. **Persisted state + invariants.** State hash/snapshot/ledger verification (`remediation-state.md` design) plus `assertStateInvariants`.
7. **Observation/alert.** Alerts disclose due service, breakdown, rain, ready-to-bale, low fuel and cold start.
8. **Ledger/NAV settlement.** Purchase/lease/service/repair/lay-up/fuel/sale/hay revenue posts; NAV counts machinery resale or proceeds once.
9. **Evidence class.** Source-verified for wiring; committed-artifact for reference baseline; **no runtime-probed evidence**.

## Reconciliation attempt (source-derived, not a season run)

- Costs with live posting: 1,200,000¢ purchase (or 27,000¢/month × 12 lease), ~12 L/h burn at delivered price, 0.5 h attach / 8 kph travel computed, 2% parts + 12,000¢ service floor, repair quote + parts, 8,500¢ lay-up, 3% + 15,000¢ auction settlement.
- Benefits with live posting: hay inventory value from `qualityPct`/RFV, cover biomass N via `coverCropNitrogenCredit`.
- Benefits advertised but not posted: 1.08 early-cut premium (`foragePriceFactor`), 3-day dry cutting-window advisory (`forageCutWindow`), mower setting tolerances.
- Therefore an entity-specific profit figure for this cutter cannot be derived without a runtime season and without wiring FC-03; generic seed-3 reference profit must not be attributed to the cutter.

## Findings

FC-03 is the decisive economic finding. FC-01 (free NAV mint) means any measured profit could be contaminated by an unwired value write. See `findings-and-fixes.md`.
