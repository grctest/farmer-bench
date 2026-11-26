# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable (runtime).** Source shows the full fixed-seed plumbing (deterministic streams, canonical system order, per-tick invariants, ledger/scoring, NAV buckets and a committed scripted layer path), but no authorized dispatcher probe was run and no model provider was called. The lifecycle-memory gap (LH-02) prevents a bought layer flock from aging across a second cycle, so "repeat the second cycle with durable molt/seasonality/lifecycle memory" is not established even at source level for purchased hens. Evidence class: `source-verified` for code, `committed-artifact` for the reference/driver, no `runtime-probed` claims.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Deterministic seed-addressed streams | source-verified | `core/rng.ts#RNG_STREAMS`; `facade.ts#createRun`, `run-config.ts#publishWeatherSeed` | pass structurally |
| Four-phase clock / 1,460 ticks per 365-day year | source-verified / committed-artifact | `clock.ts#PHASE_WINDOWS`; `agent-readiness.md` "Strictly crops-only farmer"; `runTick` `tick.ts:80-106` | pass |
| `runTick` runs canonical systems and asserts invariants | source-verified | `tick.ts#CANONICAL_SYSTEM_ORDER:26`, `#runTick:80-106`; `systems.ts#createStandardSystems:157` | pass |
| Ledger posts once, NAV includes herds/inventory/receivables | source-verified | `ledger.ts#postLedgerEntry:132`, `assertLedgerBalanced`; `scoring.ts#computeNav:635`, `#scoreFarmRun:813`, buckets `:452-488` | pass |
| `buildObservation` reporting pass | source-verified | `observe.ts#buildObservation`, `tick.ts:42` | pass |
| `assertStateInvariants` on every tick and persisted read | source-verified | `invariants.ts#assertStateInvariants:89`, `tick.ts:102-104` | pass |
| Fixed-seed scripted layer path exists | committed-artifact | `runner/scripted.ts:266-280, 465-562, 747-752`; `docs/reference/scripted-year-baseline.json`; README.md:3-5, CHANGELOG.md:5-7 | pass as artifact, not a runtime re-probe |
| Second cycle durable lifecycle memory for bought hens | source-verified | no `daysSinceBirth` on bought layers (`registry-livestock-sales.ts:1314`), no increment (`livestock-tick.ts:661-664`) | **fail (LH-02)** |
| Guard paths fail safely (over-cap, stale bedding, HPAI, withdrawal) | source-verified | over-cap `HOUSING_CAP_EXCEEDED`/`HOUSING_FULL` (but bypass LH-03), stale bedding observable (penalty LH-08), HPAI manual (LH-04), withdrawal `WITHDRAWAL_BLOCKED` | partial |
| Flock profitability established | — | no authorized probe; seed 3 whole-farm profitable, seeds 1–2 unprofitable (committed artifact) | **Not verifiable** |

## Public tool / action and exact schema

- `advance_one_day`, `end_phase`, `sleep` (multi-day advance via `phase-controller.ts#parseSleepRequest`, bounded by `MAX_END_DAY_TRANSITIONS`), `reflect` (reflection window), `get_observation({mode:'delta'})`, `scoreFarmRun` via reporting/tools (`tools/registry/clock.ts`, `tools/registry/observability.ts`, `runner/dispatcher.ts`).
- `buy_livestock`, `manage_livestock action:feed|water|collect|sell`, `sell_product`, `send_to_processing`, `apply_manure`, `manage_poultry`, `husbandry_task` (stages 1–11).
- No new schema is introduced at this stage; all mutations pass `validateToolArgs` (`runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`tools/registry-types.ts:276`) at `runner/dispatcher.ts:1169, 1387`.

## Registration / availability predicate

`TOOL_REGISTRY` is immutable and duplicate-free (`tools/registry.ts:380-441`); `providerVisibleTools`/`exportToolSchemas` project the provider view (`:520-604`); `availableToolsForState` applies phase and state predicates (`:498-517`). Dispatcher round budgets, bankruptcy gates, idempotency (`invokeTool` `:798-867`, `idempotencyKey` `:775-792`) and horizon clamping (`:1195-1223`) bind all calls.

## Handler

`invokeTool` validates/normalises, calls `tool.invoke(state, args, context)` (`dispatcher.ts:1384-1407`), classifies thrown errors (`classifyToolError`), and records the transcript. `invokeBatch` provides transactional rollback (`dispatcher.ts` `invokeBatch`). No handler changes for this stage.

## Engine mutation

Each phase tick advances clock → climate → events → scheduler → agronomy → livestock → apiary → aquaculture → machinery → labor → markets → supplyShocks → competitors → finance → scoring → observation (`tick.ts:26-43`), then `assertStateInvariants` (`tick.ts:102-104`). Layer state (head, reserves, egg units, manure, cycle batches, treatments) is carried in the immutable `FarmState` spread (`tick.ts:95-104`).

## Scheduler / Night caller

`createLivestockSystem` runs every phase; `createLaborSystem` runs Night domain passes (`labor-system.ts:583-613`); finance Night settlement is a fixed ordered pipeline (`finance.md:13-17`, `finance-system.ts`). The dispatcher closes phases through `end_phase`/`sleep` with a horizon guard (`dispatcher.ts:1195-1223`).

## Persisted state + invariants

`FarmState` core plus optional seams (`state/types.ts`), ledger balance (`ledger.ts#assertLedgerBalanced`), id uniqueness across twelve collections and safe-integer sweeps (`invariants.ts:89-118`), livestock/poultry/predation seams (`invariants-livestock.ts:180-279`). Snapshot reads re-run invariants (`code-quality-improvements.md:11`, `remediation-state.md:15`).

## Observation / alert

`buildObservation` projects fields, herds, work orders, alerts, deadlines, notices, postings, opportunities and previous-day result (`tools.md:19-24`, `observe-views.ts:1860-2174`). Layer-specific content: THI/heat, bedding due, withdrawal ticks, disease, housing headroom, poultry and predation alerts.

## Ledger / NAV settlement

`postLedgerEntry` rejects unbalanced postings (`ledger.ts:132`); `scoreFarmRun` (`scoring.ts:813`) returns both holding and forced-liquidation bases, with `computeNav` buckets for cash, inventory, livestock, receivables, feed reserves, weaned premium and signed herd condition (`scoring.ts:452-488, 548-579`). Terminal settlement posts only on the forced-liquidation basis (`scoring.md:19`). Receivables from processor pickups settle at Night with a published miss penalty (`livestock.ts:599-656`).

## Exact source symbols

`engine/tick.ts#CANONICAL_SYSTEM_ORDER:26`, `#runTick:80`; `engine/ledger.ts#postLedgerEntry:132`; `engine/scoring.ts#computeNav:635`, `#scoreFarmRun:813`; `engine/state/invariants.ts#assertStateInvariants:89`; `engine/observe.ts#buildObservation`; `runner/dispatcher.ts#invokeTool:798`, `#invokeBatch`, `idempotencyKey:775`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry.ts#TOOL_REGISTRY:380`, `#exportToolSchemas:586`; `runner/scripted.ts:266-280, 465-562, 747-752`.

## Gaps

- **LH-02 (High)** — lifecycle memory is not durable for purchased hens; a second cycle cannot show the documented 400-day cull or age-driven lay decline.
- **LH-01/LH-04/LH-05/LH-03** carry into profitability: the headline range premium, HPAI economics, cull price consistency and cap enforcement are not all live, so a season-level economic claim cannot be made from source alone.
- **No runtime claim**: per the audit contract, the fixed-seed public-dispatcher probe was not authorised and was not executed. `runtime-probed` evidence count for this audit is zero.
