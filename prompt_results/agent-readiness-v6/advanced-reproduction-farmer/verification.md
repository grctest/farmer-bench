# Verification — reality vs intent (source-verified)

No `bun test`, full check chain, live model provider, or fixed-seed dispatcher probe was run. Runtime behavior was **not re-probed**; every claim below is **source-verified** from the current tree, with a deterministic schema-export introspection (no state mutation, no dispatcher). Committed artifacts are dated evidence only and are labelled as such.

## 1. Registry and dispatch chain

| Check | Current source | Result |
|---|---|---|
| Registry entry | `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`: `schedule_sync_protocol` 94.9, `transfer_embryo` 94.91, `get_advanced_reproduction_status` 94.92; exactly one entry per name | Pass — no duplicate registration |
| Assembly | `registry.ts:25` import, `:211` spread, `:844` `TOOL_REGISTRY` sort, `:907–913` duplicate-name assertion | Pass |
| Provider visibility | `registry.ts#providerVisibleTools` (968) = `TOOL_REGISTRY` + aliases filtered by `isAgentAdmitted`; `exportToolSchemas` (1157) maps the same set with `SCHEMA_CACHE` | Pass |
| Availability | `registry.ts#availableToolsForState` (1054) applies phase, `available`, `prerequisite`, `hire_contractor`, and `LIVESTOCK_ONLY_TOOLS` (1041–1051: both mutation tools) gated on `hasDomain(state,'livestock')` | Pass |
| Schema generation | `registry.ts#fallbackInputSchema` (435) → `input-schema-fallbacks.ts#fallbackArgKeysFor` (1401) merges `TOOL_ARG_KEYS_BY_NAME[name]` with `COMMON_TOOL_ARG_KEYS`; `mutationToolArgKeys` (392) narrows to described words; `canonicalizeProviderSchema` (468) + `canonicalArgKeys` (294) drop alias duplicates | Pass (ARF-L2 is a filter gap, not a parity break) |
| Alias normalization | `registry-types.ts#TOOL_ARG_ALIASES` (270) = generated snake aliases (244–262) + explicit table incl. `donor_id→donorId`, `recipient_id→recipientId`, `donorId→donorHerdId`, `recipientId→recipientHerdId` (319–322); `normalizeToolArgKeys` (354) mirrors before handler; `dispatcher.ts#invokeToolCore` applies it after validation | Pass — AR-01 not reproducible |
| Dispatch validation | `runner/tool-validation.ts#validateToolArgs` (252): normalizes, checks `dry_run`, strict-schema flag, then `tool.validationInputSchema ?? tool.inputSchema`; generated tools use `validationSchemaFor('livestock', true)` (broad, alias-tolerant) or `aliasExpandedSchema` for reads | Pass |
| Handler → engine | `scheduleSyncProtocol` → `advanced-reproduction.ts#scheduleSyncProtocol`; `transfer_embryo` → `#transferEmbryo`; status → `#advancedReproductionAlerts` | Pass |

**Deterministic schema introspection (current source, no dispatcher):** `bun -e "import {exportToolSchemas} ..."` returned:
- `schedule_sync_protocol` → `["action","donor_herd_id","dry_run","guardianHerdId","guardian_herd_id","herd_id","nightMove","protocol_id","rainNextTicks","recipient_herd_id","schedulePickup","verb"]`
- `transfer_embryo` → `["action","bred","days_bred","donor_herd_id","dry_run","guardianHerdId","guardian_herd_id","herd_id","recipient_herd_id","recipient_id","verb"]`
- `get_advanced_reproduction_status` → `["cursor","days","dry_run","from_day","limit","protocol_id","to_day","year_index","zone_id"]`

This matches the committed artifact `docs/reference/tools/livestock-7.json` (**committed-artifact**) but is established here from current source. No runtime gameplay was probed.

## 2. Caller search (every named helper has a live caller unless noted)

| Symbol | Callers found | Interpretation |
|---|---|---|
| `scheduleSyncProtocol` | `tools/registry/advanced-reproduction.ts:34` | Live public tool path |
| `transferEmbryo` | `tools/registry/advanced-reproduction.ts:71` | Live public tool path |
| `advanceReproductionNight` | `engine/labor-system.ts:532` (inside `runNightDomainPasses`) | Live Night path |
| `advancedReproductionAlerts` | `tools/registry/advanced-reproduction.ts:108`; `engine/observe-views.ts:5056` → `observe.ts#buildObservation` | Live observation + status |
| `syncProtocolConception` | `engine/advanced-reproduction.ts:281` | Live Night path |
| `syncProtocolSireSelection` | only `engine/livestock-genetics.ts:893` (inside `syncProtocolConception`) | **No selection data reaches it on the live path — ARF-M1** |
| `conceptionProbability` | `livestock-genetics.ts:907` and `livestock-husbandry.ts:440,520,532,560,659,663` | Live for timed AI and breed |
| `thiConceptionPenalty` | `livestock-breeding.ts:370` (inside `gestationLossProbability`) | New/remediation symbol present and live |
| `gestationLossProbability` | `livestock-breeding.ts:291` (inside `advanceHerdGestation`) | Live Night gestation loss |
| `embryoDonorGenetics` | write `advanced-reproduction.ts:444`; read `livestock-cohorts.ts:1433` only | **No clearing caller — ARF-H1** |
| `advanceHerdGestation` | `livestock-tick.ts:783` | Live Night birth path |
| `recordHerdBirth` | `livestock-tick.ts:1867` | Live colostrum/birth stamp |

## 3. Protocol / transfer semantics verified

- **Exact IDs:** `ovsynch`, `presynch`, `co_synch` in `SYNC_PROTOCOLS` (52–71), guarded by `isSyncProtocolId` (83–85) and the handler's `UNKNOWN_PRODUCT` branch.
- **One unfinished protocol per herd:** `protocols.some(e => !e.completed)` → `PRECONDITION_FAILED` (182–184).
- **Record cap:** `FOUNDATION_BOUNDS.maxSyncProtocols = 8` (`foundation-seams.ts:12`), checked at 179 and in `invariants-extra.ts:655`; completed records are never pruned (ARF-M2).
- **AI-date rollover:** `scheduleSyncProtocol` 190–201 normalizes `aiDay` into 1..365 with `aiYearIndex`; `advanceReproductionNight` 267–273 compares `now >= due` using the stored year/day (AR-02 not reproducible).
- **One-time completion:** `advanceReproductionNight` skips `completed` protocols (243) and sets `completed/succeeded` once (305–309); a success only sets `bred` when `stillOpen` (310–316).
- **Transfer readiness:** species compatibility and recipient-open only; no `isBreedingReady` (ARF-M3). Cost 250,000¢; success draw `< 0.5` on `breeding.conception` with `embryo_transfer` phase coordinate (403–411).
- **Transfer id uniqueness:** `ET-${year}-${day}-${recipient}-${globalTransfers+1}` (414) — resolved prior item, not re-reported.
- **Transfer records:** recipient-only append (447–450), no cap, invariant checks field validity only (ARF-M4).
- **ET forecast row:** `forecastOnly:true`, `dueDay = Math.min(365, ...)` and `dueYearIndex = clock.yearIndex` (459–471) — ARF-L1 confirmed at current owner.

## 4. Settlement, observation and durability

- **Ledger:** `pay()` (advanced-reproduction.ts:137–155) posts `veterinary debit / cash credit` via `ledger.ts#postLedgerEntry` and derives `finance.cashCents` from `accountBalanceCents(ledger,'cash')`. `postLedgerEntry` rejects unbalanced postings per `lat.md/finance.md#Ledger`; no caller price enters.
- **Observation:** `advancedReproductionAlerts` → `observe-views.ts#buildObservationTail` (5056) → `observe.ts#buildObservation` (4013/4019). Status read returns `herds` + `pending`. `herdDetailView` (4042) exposes `breeding`/`calvingDue`.
- **Invariants:** `invariants.ts#assertStateInvariants` calls `assertExpansionState` at line 148; `invariants-extra.ts:652–674` validates reproduction records. Ledger balanced via `assertLedgerBalanced`.
- **Scoring / NAV:** `scoring.ts#scoreFarmRun` (1291) sums `livestockNavValueCents(herd, opening) - herd.valueCents` (672–677) and `herd.valueCents` (798); `zone-observability.ts#livestockNavValueCents` (321–362) falls back to raw value for purchased herds (ARF-H2).
- **Persistence across tick/phase/year:** protocol/transfer seams are plain persisted `HerdState` fields validated at night close; no runtime replay was performed.

## 5. Evidence inventory

| Evidence | Class |
|---|---|
| Current `src/farmbench/**` reads (engine, tools, runner, core, state) | source-verified |
| Deterministic `exportToolSchemas()` introspection | source-verified (static schema generation, no dispatcher) |
| `docs/reference/tools/livestock-7.json` provider props | committed-artifact (dated; cross-check only) |
| `lat.md/livestock-systems.md`, `livestock.md`, `finance.md`, `tool-domains.md`, `tool-plumbing.md`, `tool-catalog.md`, `simulation.md`, `scoring.md`, `invariants.md`, `state-seams.md`, `README.md`, `CHANGELOG.md` | source-verified design intent (docs) |
| Prompt's post-remediation notes; sibling `breeding-genetics-farmer` findings | historical (leads only; re-derived from source) |
| Fixed-seed dispatcher run / live model | **not performed — runtime behavior not re-probed** |

## 6. Verdict reconciliation

- No Critical finding: no core-loop blocker, no state-corruption that halts the harness, no money mint (all fees balanced).
- Two High: false donor parentage (ARF-H1) and calf crop not settling in NAV for the purchased breedable herd (ARF-H2).
- Four Medium: inert sire selection (ARF-M1), lifetime protocol cap (ARF-M2), transfer readiness skip (ARF-M3), unbounded/one-sided transfers (ARF-M4).
- Two Low: ET forecast due-date clamp (ARF-L1, the still-open item from the prompt), status read has no herd filter (ARF-L2).
- Overall **Partially functional**; technical support partial, economic result **Not verifiable** by source alone.
