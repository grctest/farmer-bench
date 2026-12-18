# Stage 3 — Execution

**Question (prompt §3.3):** Trace `manage_livestock` actions `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`: exact action names, species gates, per-head cost, seeded complication, bounded records.

**Stage verdict: Fully functional (static).** The loop is live end-to-end in current source. Runtime dispatcher success was **not** re-probed.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (with RP-NEW-01 caveat) | Exactly one `manage_livestock` registry entry (`livestock.ts:88-101`), domain `livestock`, phase `M/A/E`, provider-visible; `action` is a free-form string so all five action ids are admitted. `tag_id` is the canonical action; `scrapie_tag` is the sheep alias (`registry-livestock.ts:327-331`). No `tag` action exists. |
| Reachable | Pass | `available: state.livestock.length > 0`, `prerequisite: 'livestock'`; `buy_livestock` has no availability gate, so a fresh farm can create a herd. Cash checked in engine. |
| Executed | Pass (static) | `manageLivestock` layered hand-off → followups → husbandry → depth; `HUSBANDRY_ACTION_HANDLERS` maps the five ids to `routineProcedureHusbandry`, which calls `applyRoutineProcedure`. Dispatcher normalizes and validates args before invoke. |
| Effective | Pass | Each call posts integer-cent cost, mutates `healthPct`, appends a bounded record, and (on complication) appends a treatment and posts an extra charge. |
| Observable & recoverable | Pass for execution result; partial for discovery | Handler returns `costCents` and `complication`; guard codes are specific (`UNKNOWN_PROCEDURE`, `WRONG_SPECIES`, `PRECONDITION_FAILED`, `UNKNOWN_HERD`, `SPECIES_NOT_ALLOWED`, `SKILL_TOO_LOW`, `OPERATOR_NOT_QUALIFIED`, `INSUFFICIENT_FUNDS`) and non-destructive. Action-name discovery remains RP-NEW-01. |
| Settled & durable | Pass | `finance.cashCents = accountBalanceCents(ledger, 'cash')` after posting; `herd.procedures`, `procedureSequence`, `treatments`, `healthPct` persisted; invariant caps/validates. |
| Repeatable & economical | Partial | Different procedures may run on different days; same-procedure/same-tick duplicate refused (`PRECONDITION_FAILED` L1405-1421). Economic viability not verifiable (stage 7). |

## Complete trace

- **Public tool / action / schema** — `manage_livestock` at `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81. Generated provider schema from `fallbackArgKeysFor('manage_livestock')` (`input-schema-fallbacks.ts:1399-1420`); `action` typed as plain string (`L1846`); `herd_id`/`herdId`, `operator_id`/`operatorId` alias pairs in `TOOL_ARG_ALIASES` (`registry-types.ts:270-281`). No hand-written schema overrides it. **source-verified**
- **Registration / availability** — `TOOL_REGISTRY` built once and sorted (`registry.ts:844-905`); `TOOL_BY_NAME` throws on duplicates (`L907-913`); `providerVisibleTools()` = `TOOL_REGISTRY + ALIAS_TOOL_ENTRIES` filtered by `isAgentAdmitted` (`L968-969`); `availableToolsForState()` applies `available`, `prerequisite`, external-labor and livestock-domain gates (`L1054-1088`). **source-verified**
- **Handler chain** — `registry-livestock.ts#manageLivestock`:
  - herd lookup, `inspect`/`processor_queue`/`trim` short-circuits (L300-319);
  - sheep aliases `famacha_score→fec_test`, `scrapie_tag→tag_id` (L327-342);
  - `LIVESTOCK_ACTION_HANDLERS` (L3631-3642) → `manageLivestockFollowups` (L404) → `manageLivestockHusbandry` (L407-414) → `manageLivestockDepth` (L416-423);
  - `finishResult` charges direct-herd-chore usage where applicable (L343-383).
  - `HUSBANDRY_ACTION_HANDLERS` at `registry-livestock-husbandry.ts:1586-1607` maps `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `pen_cleaning` → `routineProcedureHusbandry`. **source-verified**
- **Engine mutation** — `engine/routine-husbandry.ts#applyRoutineProcedure (L220-368)`:
  - procedure table `ROUTINE_PROCEDURES (L46-109)`: dehorn 2200c/0.6/`[beef_cow_calf,dairy_cow,feedlot]`/0.06; castrate 1800c/0.5/`[beef_cow_calf,dairy_cow,feedlot,swine,sheep]`/0.08; tag_id 600c/0.3/incl. layer+broiler/0.01; hoof_trim 1400c/0.6/`[beef_cow_calf,dairy_cow,feedlot,sheep]`/0.04; dental 900c/0.7/same as hoof_trim/0.03; pen_cleaning 1200c/0.3/all housed/0.
  - `procedureAllowsSpecies (L115-122)` is the species authority; handler adds a redundant swine denial set at `registry-livestock-husbandry.ts:1393-1404` (RP-03a).
  - cost `Math.max(1, Math.round(costCents * Math.max(1, herd.head)))` (L266-269) — integer cents, per head, floored at 1; `INSUFFICIENT_FUNDS` if cash short (L270-272).
  - sequence from highest numeric suffix of retained record ids (L252-261); `MAX_PROCEDURES_PER_HERD = 20` (L190) with `slice` retention (L262-265).
  - complication draw: `uniform(seed,'husbandry.routine',clock.day,rngPhaseCoordinate(yearIndex,'night','routine',herdId),sequence)` (L273-279); stream registered in `core/rng.ts#RNG_STREAMS` (`'husbandry.routine'`, L72). **source-verified**
  - complication: `complicationCostCents = round(costCents*0.5)` (L281-283), `withdrawalTicks = 14*4 = 56` (L192,284), `recordTreatment(herdId, 'routine:<proc>', clock.ticks, 56, undefined, 'proc-<year>-<herd>-<proc>-<seq>')` (L285-294).
  - record id `PROC-<year>-<herd>-<proc>-<seq>` (L295-308), includes `followUpDueDay = day+14`, `withdrawalTicks`, `complicationCostCents` only on complication (L301-307).
  - ledger: debit `veterinary` / credit `cash` for the base cost (L309-317) and a second balanced entry for the complication charge (L318-336); `finance.cashCents` re-derived from ledger (L355-363).
  - `healthPct` changes by `welfareDelta - (complication ? 5 : 0)`, clamped 0..100 (L345-353); `pen_cleaning` additionally calls `recordCareTask` (L364-366).
- **Scheduler / Night caller** — none. Procedures are synchronous paid agent actions (scope guardrail: not a mustered session). The `husbandry.routine` draw uses a `'night'` phase coordinate for determinism but is not a Night tick system. **source-verified**
- **Persistence / invariants** — `herd.procedures` bounded at 20; `assertCropAnimalCareState` (`invariants-extra.ts:466`, procedure block L597-611) checks cap, `isRoutineProcedure(record.procedureId)` and `day` in 1..365; called by `assertStateInvariants` (`invariants.ts:141`). It does **not** check id uniqueness or `procedureSequence` monotonicity (RP-03b). **source-verified**
- **Observation / alert** — handler result data `{herdId, action, costCents, complication}` plus `ignoredArgs` when caller `skill` supplied (`registry-livestock-husbandry.ts:1450-1465`); aggregate score/multiplier in `observe.ts:559-567`. **source-verified**
- **Ledger / NAV settlement** — `postLedgerEntry` (`engine/ledger.ts#postLedgerEntry`) enforces balanced debits/credits; cash derived from `accountBalanceCents`. Procedure-driven `healthPct` change feeds terminal herd valuation via `livestockNavValueCents` (scoring doc). **source-verified**

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| `tag_id` is the action; `scrapie_tag` aliases to it; no `tag` action | source-verified | `registry-livestock.ts:327-331`; `registry-livestock-husbandry.ts:1604` | Confirmed |
| Exactly one `manage_livestock` registration, correct phase/domain | source-verified | `livestock.ts:88-101`; `registry.ts:844-913,968-969` | Confirmed |
| All five actions dispatch to `applyRoutineProcedure` | source-verified | `registry-livestock-husbandry.ts:1586-1607,1382-1433` | Confirmed |
| Species gates from `ROUTINE_PROCEDURES.allowedSpecies` | source-verified | `routine-husbandry.ts:46-122,240-242` | Confirmed |
| Per-head integer cash, insufficient-funds guard | source-verified | `routine-husbandry.ts:266-272` | Confirmed |
| Seeded complication on `husbandry.routine` stream | source-verified | `routine-husbandry.ts:273-280`; `core/rng.ts:72` | Confirmed |
| Bounded 20-record history with derived sequence | source-verified | `routine-husbandry.ts:190,252-265,295-308` | Confirmed |
| Cash/ledger parity after posting | source-verified | `routine-husbandry.ts:309-363`; `ledger.ts#postLedgerEntry` | Confirmed |
| Duplicate same-tick procedure refused non-destructively | source-verified | `registry-livestock-husbandry.ts:1405-1421` | Confirmed |
| Invariant enforces cap/kind/day, not id uniqueness | source-verified | `invariants-extra.ts:597-611`; `invariants.ts:141` | Confirmed → RP-03b |

## Relevant findings

- RP-03 (Low) — species-denial duplication and id/sequence invariant gap.
- RP-NEW-01 (Medium) — these action names are not advertised by any public tool.
- RP-02 (Medium) — complication `followUpDueDay` has no reader.
