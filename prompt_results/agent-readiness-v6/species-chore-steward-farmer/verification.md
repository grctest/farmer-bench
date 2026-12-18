# Verification record — species-chore steward farmer

## What this audit did

- Read all non-test Markdown directly under `lat.md/` (focus: `livestock-systems.md`, `livestock.md`, `community-welfare.md`, `machinery-labor.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `validity-evidence.md`, `lat.md/lat.md`, `provenance-integrity.md`) plus root `README.md` and relevant `CHANGELOG.md` entries. Did **not** read `plans/` or `deferred/`.
- Re-derived current behavior from `src/farmbench` source: registry assembly/gating, handler → engine mutation → Night caller → observation → ledger/scoring → invariants.
- Searched every named helper for live callers (`advanceSpeciesChoresNight`, `advancePredationNight`, `assignedGuardianReduction`, `recordDirectHerdChore`, `holdingTempC`, `mortality_pickup`, `poultryFlockObservation`).
- Wrote only these report markdown files; no source, test, catalog, config, or `lat.md/` doc was modified.

## What this audit did NOT do (per hard constraints)

- **No tests / test commands** (`bun test`, check chain, CI) were run.
- **No fixed-seed dispatcher probe.** Runtime behavior was **not re-probed**; the optional probe requires explicit operator authorization, which was not given. Every runtime claim is therefore absent; no persona terminal NAV exists.
- **No live model/provider / LLM API** was invoked.
- **No subagents** were spawned; all work was done in this session.

## Verification checklist (prompt §3–§4)

| Check | Result | Evidence class | Symbol / note |
|---|---|---|---|
| Exactly one registry entry per species tool; no placeholder/shadow | Pass | source-verified | `tools/registry.ts#TOOL_REGISTRY:844-905`, `TOOL_BY_NAME` duplicate throw `:908-917`; `speciesHusbandryToolEntries`, `predationToolEntries`, `livestockToolEntries` each single entry. Provider admission via `isAgentAdmitted:962-964`. |
| Schema admits `herdId`/`herd_id`, `choreId`/`chore`, `operatorId`/`operator_id`, action aliases | Pass | source-verified | `tools/input-schema-fallbacks.json#perform_species_chore` lists all keys; `TOOL_ARG_ALIASES` mirrors snake_case (`registry-types.ts:270-299`); `normalizeToolArgKeys` mirrors without deleting (`lat.md/tool-catalog.md:168`). |
| Correct phase/domain; provider-visible | Pass | source-verified | Tools `M/A/E`, domain `livestock`, `readOnly` for `get_species_status`, `phase '*'`; no `placeholders` on these entries. |
| Reachable without hidden state or caller-forged values | Pass (static) | source-verified | No `prerequisite` on species tools; `stockOperatorQualified` exempts owner/empty id and gates hires (`routine-husbandry.ts:151-169`); cash/species gates engine-owned; guardian dog reachable via `buyLivestock` cap/min-head. |
| Dispatcher validation/normalization/idempotency route to real handler | Pass (static) | source-verified | `invokeToolCore` guard order and idempotency key (`lat.md/tools.md#Dispatcher sessions`); handlers return replacement state. Not runtime-probed. |
| M/A/E phase locks; Night gating | Pass | source-verified | Tool phases; `advanceSpeciesChoresNight` night-only guard (`species-husbandry.ts:941`). |
| Species compatibility/cash checks | Pass | source-verified | `performSpeciesChore:288-292,312-314`. |
| Repeat-interval behavior | **Fail (SC-02)** | source-verified | Only same-tick `lastChoreId` dedup; alternation repeat; intervals consumed only by alerts/Night notices. |
| Direct labour/cash postings; capacity bypass | Partial (SC-03) | source-verified | Labour/cash entry present (`:553-569`); `recordDirectHerdChore` not called. |
| State effects persist and reach consumers | Partial (SC-01, SC-04, SC-05) | source-verified | Litter/brooder/care/health/floor-egg consumers live; `mortality_pickup` no effect; egg lot ledger posting missing; warm haircut dead. |
| Alerts/Night: litter decay, brooder expiry, missed notices | Pass | source-verified | `advanceSpeciesChoresNight:960-1011`; live caller `labor-system.ts:548,1174`. |
| Owner-only vs hired-crew Night paths | Pass | source-verified | Unconditional Night call in `createLaborSystem` (`labor-system.ts:1173-1175`). |
| Predation separate opt-in; walk changes risk only via persisted state | Pass | source-verified | `predationToolEntries`, `registerPredation`, `installPredatorControl`, `assignGuardian`, `guardianWalkReduction → assignedGuardianReduction → predationRisk`; `advancePredationNight` live caller. |
| Duplicate herd/chore/notice ids | Pass (static) | source-verified | Egg lot id `EGG-CHORE-<herd>-<year>-<day>` with same-day guard + inventory check (`species-husbandry.ts:351-357,420-449`); `uniqueNoticeId`; per-herd stamps. |
| Integer egg/head quantities | Pass | source-verified | `dozens`/`quantity` integer math (`species-husbandry.ts:394-408`); `buyLivestock` safe-integer head (`registry-livestock-sales.ts:1838-1852`). |
| Rejection rollback | Pass | source-verified | Early returns without mutation; dispatcher commits returned state only. |
| Ledger post once; NAV reconciles | Partial (SC-04) | source-verified | `postLedgerEntry` balanced + monotonic ids (`ledger.ts`); `assertStateInvariants` cash equality and posting uniqueness (`invariants.ts:1232-1259`); chore-minted egg lots skip inventory posting. |
| Scoring includes relevant assets/liabilities | Pass for persona seams | source-verified | `scoring.ts#collectRawSums:771-775` (inventory lots), `zone-observability.ts#livestockNavValueCents:320-360` (herd health), `scoreFarmRun` dual basis. |
| Recovery across next tick / year boundary | Pass (static) | source-verified | `choreOrdinal = yearIndex*365+day`; notices notice-id dedupe; no cross-year stamp collision identified. |
| Second cycle / guard paths fail safely | Pass (static) | source-verified | Specific rejection codes with no mutation; Night idempotency by notice id. |
| Fixed-seed 365-day reachability of terminal state | Not verified | not probed | No dispatcher probe; cannot claim runtime success. |
| Economic viability | Not established | committed-artifact (not persona) + source arithmetic | Generic reference seeds unprofitable; one positive egg-seam arithmetic bound; neither establishes persona profit. |

## Symbol-to-line evidence map (current source)

| Symbol | File:line |
|---|---|
| `SPECIES_CHORES` | `engine/species-husbandry.ts:176-240` |
| `registerSpeciesDetail` | `engine/species-husbandry.ts:804-823` |
| `performSpeciesChore` | `engine/species-husbandry.ts:275-595` |
| `speciesChoreAlerts` / `speciesChoreProjection` | `engine/species-husbandry.ts:666-774` / `:780-801` |
| `advanceSpeciesChoresNight` | `engine/species-husbandry.ts:937-1081` |
| `guardianWalkReduction` | `engine/species-husbandry.ts:602-643` |
| `runNightDomainPasses` / Night call | `engine/labor-system.ts:520-558` / `:548,1174` |
| `createLaborSystem` | `engine/labor-system.ts:568-` (Night call `:1173-1175`) |
| `assignedGuardianReduction` / `predationRisk` / `installPredatorControl` / `advancePredationNight` | `engine/predation.ts:272-294` / `:373-436` / `:696-744` / `:880-1053` |
| `speciesHusbandryToolEntries` / `predationToolEntries` | `tools/registry/species-husbandry.ts:21-128` / `tools/registry/predation.ts:23-171` |
| `TOOL_REGISTRY` / `availableToolsForState` / `isAgentAdmitted` | `tools/registry.ts:844-905` / `:1054-1088` / `:962-964` |
| `buildObservation` / `speciesChoreView` | `engine/observe.ts:4481-4482,2821-2832`; `engine/observe-views.ts:5054,6063-6066` |
| `recordDirectHerdChore` / `HERD_CHORE_PHASE_CAP` | `engine/herd-work.ts:128-199` / `:52` |
| `EGG_CENTS_PER_DOZEN` | `engine/automation-effects.ts:78-81` |
| `poultryFlockObservation` | `engine/poultry.ts:1003` |
| `livestockSaleBookValueEntries` | `engine/livestock-value.ts:369-436` |
| `livestockNavValueCents` | `engine/zone-observability.ts:320-360` |
| `assertStateInvariants` / livestock invariants | `engine/state/invariants.ts:1232-1259`; `engine/state/invariants-livestock.ts:181-199,441-460` |

## Final statement

A source-only audit can establish the six defects above and confirm the two resolved items. It **cannot** prove that a fixed-seed 365-day species-chore run reaches terminal state or turns a profit; those remain **not re-probed** and **not established**, respectively. Overall verdict: **Partially functional**; technical support partially functional, economic viability not established.
