# Verification — what was checked, how, and what was not re-probed

## Method and constraints

- **Source-first.** Design docs were read before source; current findings were formed from current files. Prior `agent-readiness*`/`code-quality*` audits were consulted **only** for historical finding IDs after the source trace (there was no prior folder at `prompt_results/agent-readiness-v6/herd-work-day-farmer/` at start). No `plans/` or `deferred/` material was used.
- **No tests/check chain.** No `bun test`, `npm test`, CI check, or harness invocation was run, per operator instruction.
- **No dispatcher probe.** No fixed-seed public-dispatcher, live model provider, or LLM API call was made. **Runtime behavior was not re-probed.** A source-only audit can establish a defect or an impossibility; it cannot claim a dispatcher path succeeds.
- **No modifications.** Source, tests, catalogs, config and `lat.md/` were not changed. Only the ten report files in this folder were written.
- **Evidence labels.** Every material claim in this folder is `source-verified`; historical pre-fix behavior is `historical`; no claim is `runtime-probed`; no `committed-artifact` was used as proof of current behavior (committed artifacts are dated evidence, not proof).

## Symbol / caller checklist (source-verified)

| Required symbol / path | Present | Live caller / wiring |
| --- | --- | --- |
| `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | yes | spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:142`; single entry, order 116.1 |
| `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | yes | `src/farmbench/tools/registry.ts:968 / 1157 / 1054`; `manage_herd_work` in `LIVESTOCK_ONLY_TOOLS` at 1047 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | yes | `src/farmbench/runner/tool-validation.ts:252`, `src/farmbench/tools/registry-types.ts:354`, `src/farmbench/runner/dispatcher.ts:944` |
| `#scheduleHerdWorkDay`, `#runWeighSession`, `#runHoofTrimSession`, `#runDrenchDecision`, `#advanceHerdWorkNight` | yes | all in `src/farmbench/engine/herd-work.ts`; Night owner at `labor-system.ts:547` |
| `HERD_WORK_KINDS`, `MAX_HERD_SESSIONS`, `trim`→`hoof_trim`, `herdId|herd_id`, `sessionId|session_id` | yes | registry handler + engine; closed kinds `hoof_trim|weigh|drench` |
| `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` | yes | used as weigh fallback at `herd-work.ts:381`; species-specific |
| `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `#TREATMENT_PRODUCT_RULES`, `#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | drench path uses efficacy + rules; disposal constant used at lines 1603/1613/1619 |
| `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed` | yes | treatment recorded in drench; sale gate propagated to seven outlets |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#procedureAdjustedSaleCents` | yes | gate called at 7 public tool sites; pricing seam at 2 sites |
| `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` | yes | re-exported by `herd-work.ts:35`; consumers at `animal-care.ts:622`, `herd-health-programme.ts:331`, `observe.ts:681`, `herd-work.ts:234` |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | Night caller of `advanceHerdWorkNight`; no `manage_fridge` action registered |
| `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `#bcsTrend`, `#feedHazardTrigger`, `#nextBcsHistory`, `#feedHazardLotNotice` | yes | callers: `livestock-tick-helpers.ts:313`; `animal-care.ts:901/971` + `foundation.ts:491`; `feedHazardLotNotice` (129) → `livestock-tick.ts:1474`; weigh (390) + tick (1718) |
| `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#conditionScoreFromHealth` | yes | `livestock.ts:305` via live tick; weigh fallback at `herd-work.ts:394` |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | passes computed `conditionScore` into `updateLivestock` at 1613; BCS spread at 1791 |
| `herdWorkAlerts`, `buildObservation`, `herdDecisionProjection`, `noticeEnablingTool`, `namedDeadlines` | yes | alerts merged at `observe-views.ts:5073`; herd-work view at `observe.ts:665`; deadline gap is HWM-07 |
| `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `computeNav`, `assertStateInvariants` / `assertHerdWorkState` | yes | balanced postings; overtime once-key; NAV includes livestock; herd-work invariants at `invariants-extra.ts:1044` |
| Duplicate session/notice/treatment ids | checked | `uniqueNoticeId` suffixes collisions; `recordTreatment` id includes session id; invariant asserts unique session ids |
| Safe-integer head/dose/price inputs | checked | no caller head/dose/price reaches muster settlement; `refuel_generator` enforces safe integer litres; caller FEC/weight ignored |

## Gate-by-gate verdict (source-verified only)

| Gate | Overall result | Basis |
| --- | --- | --- |
| Exposed | **Partial** | One correct registry entry and handler coverage; provider schema/cheat-sheet omit `kind`/`day` and required alternatives (HWM-03). |
| Reachable | **Pass** | Domain/phase/operator/cash/FEC/capacity gates all have named enabling tools; no caller-forged state reaches handlers. |
| Executed | **Partial** | Engine mutations and dispatcher validation/normalization/idempotency are wired; booking has no work-order activation (HWM-01). |
| Effective | **Fail for mustered drench** | Weigh/cold-chain/condition effects are real; drench efficacy is cosmetic (HWM-04) and compliance gate bypassed (HWM-05). |
| Observable/recoverable | **Partial** | Alerts/observation/published reads exist; `status` next-step hint and named deadlines are missing (HWM-07). |
| Settled/durable | **Pass** | Balanced ledger, once-keyed overtime, bounded state, invariants across tick/phase; no money mint found. |
| Repeatable/economical | **Not verifiable** | Source proves one-time completion and pruning; a 365-day run was not executed. |

## Static boundary facts (source-derived, not runtime outcomes)

- **Horizon impossibility.** `absoluteRunDay(yearIndex,day)=yearIndex*365+day-1`; a 365-day attempt starting at year 0/day 1 ends at absolute day 365 (`src/farmbench/season/attempt.ts#targetAbsoluteDay`), so year 1 is only the terminal boundary, not a traversable season. A "cross a year boundary" repeat must use a >365-day horizon.
- **Due-day gate.** `dueOrdinal = scheduledYearIndex*365+scheduledDay`, `nowOrdinal = clock.yearIndex*365+clock.day`; booking rejects `scheduledDay < clock.day`; completion rejects `dueOrdinal > nowOrdinal`.
- **Weight bound.** `avgWeightKg = round(baseline * (0.97 + noise*0.06))` with `noise∈[0,1)`, giving a `[0.97,1.03)` multiplier on a species-specific baseline; no caller weight is read.
- **Fridge path.** 3-day seeded outage → scheduler Night restores power on the third night before the labor Night fridge pass, so at most two warming nights (`+4` each) → one excursion → efficacy 0.9; a 25% annual outage probability means many seeds see no cold-chain event at all.
- **Withdrawal.** 48/72/96/120 ticks by product; `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)`; sale blocked via `livestockSaleGate` at every outlet until zero.
- **Drench efficacy gate.** Targeted requires `daysSinceFec≤60` and `fecEpg≥200`; programme FEC interval is 90 days (HWM-06).

## Limitations and what a later runtime verification should do

1. With operator authorization only: run a fixed-seed (`--seed 1`) 365-day dispatcher attempt through `invokeTool`, recording ruleset id, opening scenario and active domains, and confirm at least one full book→weigh→trim→drench→status cycle and a second cycle after pruning.
2. Assert the exported schema (`exportToolSchemas()`) actually contains `kind`/`day` after the HWM-03 fix, and that a native-shaped call with only advertised properties succeeds.
3. Confirm no HARNESS_ERROR or invariant exception across phase and horizon boundaries, and that cash/NAV reconcile to ledger postings (booking, overtime, refuel, generator fuel).
4. Check the FEC-targeted drench branch and the restricted-product rejection branch from HWM-04/HWM-05; verify withdrawal blocks a sale on the penultimate tick and clears on the last.
5. Re-run the cold-chain probe with `report_grid_outage` on an owned power seam; confirm `fridgeExcursions`, `vaccineEfficacy`, and both vaccination consumers agree.

None of items 1–5 was performed in this audit. All findings are therefore `source-verified` defects/impossibilities, not `runtime-probed` successes or failures.
