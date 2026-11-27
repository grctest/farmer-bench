# Stage 12 — Profit, invariants and repeatability

**Verdict:** Partially functional; economics not verifiable. Source semantics allow a 365-day flock cycle through acquisition, feed/mineral, water, pasture, shearing, drenching, tagging, vet, sales, manure and NAV, and state persists across ticks/year boundaries. No fixed-seed dispatcher run was executed, so no flock P&L or terminal-state success is claimed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` advances all systems then checks invariants | `src/farmbench/engine/tick.ts:80` (`runTick`); `lat.md/simulation.md:17` | source-verified + committed-artifact |
| `buildObservation` publishes state each round | `src/farmbench/engine/observe.ts:1669` | source-verified |
| `postLedgerEntry` rejects unbalanced postings | `src/farmbench/engine/ledger.ts:132` | source-verified |
| `scoreFarmRun` NAV both bases, herd/inventory/receivables | `src/farmbench/engine/scoring.ts:813`, `:389-394`, `:452-518` | source-verified |
| `assertStateInvariants` hub | `src/farmbench/engine/state/invariants.ts:89` | source-verified |
| Annual shear keyed to `yearIndex` survives year boundary | `animal-enterprises.ts:207`, `animal-care.ts:329` | source-verified |
| Gestation integer `daysBred` survives year boundary | `livestock-breeding.ts:252-291` | source-verified |
| Reference baseline seed 3 profitable, seeds 1–2 unprofitable | root `README.md:3`, `CHANGELOG.md:12`; `lat.md/validity-evidence.md:11` | committed-artifact |

## Full trace

- **Public tool / exact schema.** The full public tool chain used by a sheep season: `buy_livestock`, `manage_livestock` (feed/water/minerals/treat/breed/collect/sell/health), `manage_water`, `manage_parasites` actions via `manage_livestock`, `husbandry_task`, `perform_species_chore`, `shear_wool`, `apply_manure`, `sell_product`, `send_to_processing`, `get_observation`, `get_herd_status`, `end_phase`/`end_day`. Schemas are generated closed fallbacks except where hand-written; price-like caller keys are filtered (`input-schema-fallbacks.ts:18-39`).
- **Registration / availability.** Each is registered once in `TOOL_REGISTRY` (`tools/registry.ts:380`), assembled from domain arrays at `:113-193`; `providerVisibleTools` (`:520`) excludes placeholders; `availableToolsForState` (`:498`) enforces phase, `available`, `prerequisite` and livestock-only gate (`:485-495`).
- **Handler.** `invokeTool`/`invokeToolCore` (`runner/dispatcher.ts:798`, `:881`) enforce phase locks, bankruptcy, owner-capability blocks, tool availability, 3-strike call locking, arg shape, schema validation (`tool-validation.ts:39`) and idempotency (`:774-775`); handler invoked with `normalizeToolArgKeys(args)` at `:1385-1389`; result code narrowing at `:1408`.
- **Engine mutation.** Each handler mutates a copy of `FarmState`; `advanceHerdForTick` (`livestock-tick.ts:536`) and `advanceHerdDetail` (`livestock-detail-tick.ts:107`) run the daily production/health/gestation update; `runTick` (`tick.ts:80`) composes systems and checks invariants.
- **Scheduler/Night caller.** Night finance passes (`finance-system.ts`), shared night domain passes (`labor-system.ts#runNightDomainPasses`), scheduler (`scheduler/index.ts`) and work orders are part of `CANONICAL_SYSTEM_ORDER`. Livestock chores themselves remain tool-direct (SH-11).
- **Persisted state + invariants.** Snapshots commit state hash + ledger/events (`persistence/snapshot-storage.ts`); persisted reads re-run `assertStateInvariants` (per `lat.md/error-model.md:31`); `assertStateInvariants` hub (`invariants.ts:89`) checks ids, non-negative integers, ledger cash vs `finance.cashCents`.
- **Observation / alert.** `buildObservation` (`observe.ts:1669`) per round; notice/enabling-tool normalization (`observe-alerts.ts`, `enabling-tool-integrity.ts`).
- **Ledger / NAV settlement.** All money movements use `postLedgerEntry` (`ledger.ts:132`); `scoreFarmRun` (`scoring.ts:813`) returns both holding and forced-liquidation bases; herd/inventory/receivables included (`:389-518`).
- **Exact source symbols.** `runTick` `tick.ts:80`; `TOOL_REGISTRY` `registry.ts:380`; `invokeTool` `dispatcher.ts:798`; `validateToolArgs` `tool-validation.ts:39`; `buildObservation` `observe.ts:1669`; `postLedgerEntry` `ledger.ts:132`; `scoreFarmRun` `scoring.ts:813`; `assertStateInvariants` `invariants.ts:89`.
- **Evidence class.** source-verified; reference profitability committed-artifact; runtime-probed: **none**.

## §3 specific checks / reconciliation

- **365-day reconciliation from source:** acquisition 25000¢/head debited to ledger (`registry-livestock-sales.ts:1245-1253`); hay/mineral/water from inventory and reserves (`livestock-tick.ts:847-951`); shearing mints wool lot at 113¢/lb (`animal-enterprises.ts:211-232`); lamb/cull lots at 180¢/lb catalog and state-derived cull class (`livestock-cohorts.ts:1256`); vet/copper fees posted (`registry-livestock-followups.ts:638-657`); manure accumulated (`livestock.ts:294`); receivables and NAV scored (`scoring.ts:452-518`). All are live callers — source-verified.
- **Second cycle durability:** `woolLastShearYearIndex` keyed to `yearIndex` allows exactly one clip per year; `daysBred` and `genetics` records persist; litter/replacement/genetics curves are published constants (`livestock-growth.ts:37`, `:76-87`, `:359`). Source-verified; a second full season was **not** executed.
- **Guard paths fail safely (source-derived):** out-of-range flock → `HOUSING_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS` except cap bypass SH-03; cattle mineral-mix → copper outcome on `minerals` action (SH-01 for the feed path); second shear → `ALREADY_SHEARED`; toxic withdrawal sale → `WITHDRAWAL_BLOCKED`. No runtime replay performed.
- **Profitability:** not verifiable from source; the committed reference baseline is a crop-and-layer script and not flock-specific (committed-artifact). Seed 3 is used as the persona seed but no profitability conclusion is drawn.
