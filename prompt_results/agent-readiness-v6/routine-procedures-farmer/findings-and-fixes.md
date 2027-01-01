# Findings and fixes

Re-derived from the current tree on 2026-12-29 for
`prompts/scenario-prompts/68-routine-procedures-farmer.md`. Method: static
source verification (`source-verified`), plus `committed-artifact` tests and
prior-report IDs as `historical` only. **No runtime probe** was authorised or
run.

## Status of prior-report items

| Id | Status | Evidence |
|---|---|---|
| RP-01 | **Resolved** (do not re-report as open) | `procedureAdjustedSaleCents` is live in `registry-livestock.ts` (`cullQuoteForHerd` line 2660 and `sellLivestock` line 2847); `procedureSaleMultiplier` feeds the welfare score (`livestock-welfare.ts` line 195); `SKILL_TOO_LOW` reports `enablingTool: 'train_worker'` (`registry-livestock-husbandry.ts` line 1472); caller `skill` is filtered from the schema (`input-schema-fallbacks.ts`) and echoed as ignored. `source-verified`. |
| RP-02 | **Still open** | see below |
| RP-03 | **Still open** | see below |

## Open findings

### RP-02 (Medium) — `followUpDueDay` is written but never read

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`
  writes `followUpDueDay: clock.day + COMPLICATION_WITHDRAWAL_DAYS` on the
  complication record (line 303). A tree-wide search finds no reader: neither
  `src/farmbench/engine/observe.ts#buildObservation`, nor
  `src/farmbench/engine/observe-alerts.ts`, nor
  `src/farmbench/tools/registry/foundation.ts#herdStatus` reads the field. No
  alert or enabling tool names a follow-up.
- **Impact:** the agent pays a complication, learns only via the generic
  `WITHDRAWAL_ACTIVE` countdown, and has no date, procedure label, or action to
  recover; the stored deadline is dead metadata.
- **Fix:** surface the record in `buildObservation` (extend the `procedure`
  array with `followUpDueDay`/`withdrawalTicks`/`complicationCostCents` for
  complicated rows), and add a domain alert in
  `src/farmbench/engine/observe-alerts.ts` (near the withdrawal alert at line
  3591) whose `enablingTool` is `manage_livestock` with a `follow_up` action
  added to `HUSBANDRY_ACTION_HANDLERS` that consumes/clears the pending
  follow-up; also add `followUpDueDay` to the `get_herd_status` withdrawal
  block.
- **Regression — positive:** a herd with a complication record shows
  `followUpDueDay` in `get_observation` and gets an alert naming
  `manage_livestock`; calling the follow-up action clears the pending deadline
  and records its cost.
- **Regression — negative:** a clean procedure (no `complication`) produces no
  `followUpDueDay`, no alert and no follow-up requirement.

### RP-03 (Low) — Handler/engine species codes diverge and record ids are hyphen-parsed

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry`
  returns `WRONG_SPECIES` for swine dehorn/hoof_trim/dental (line 1421) before
  calling the engine; `applyRoutineProcedure` /
  `procedureAllowsSpecies` return `SPECIES_NOT_ALLOWED` for every other
  disallowed species. Separately,
  `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` builds the
  id as `PROC-${yearIndex}-${herdId}-${procedureId}-${sequence}` and recovers
  `sequence` by a trailing-`-(\d+)` regex; hyphenated herd ids make the
  composite ambiguous.
- **Impact:** the same invalid animal returns two different rejection codes,
  and a herd id containing a hyphen could in principle make the high-water scan
  parse the wrong suffix.
- **Fix:** delete the swine precheck and let `procedureAllowsSpecies` own the
  species gate (single code `SPECIES_NOT_ALLOWED`); or map the handler precheck
  to `SPECIES_NOT_ALLOWED`. Store the high-water on `procedureSequence`
  (already persisted) and stop parsing ids, or use a non-hyphen delimiter /
  `encodeURIComponent` of the parts.
- **Regression — positive:** swine + `dehorn` returns `SPECIES_NOT_ALLOWED`
  with no cash or record; a hyphenated herd id advances `procedureSequence` and
  never repeats `PROC-…`.
- **Regression — negative:** a legitimately allowed species still passes and a
  fresh herd starts at sequence 1.

### RP-04 (Medium) — Target procedures are hidden from the provider-visible action surface

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`
  `manage_livestock` description (line 131) enumerates actions but never names
  `dehorn`, `castrate`, `tag_id`, `hoof_trim` or `dental`.
  `MANAGE_LIVESTOCK_ACTIONS`
  (`src/farmbench/tools/livestock/registry-livestock.ts`, line 3660) includes
  `pen_cleaning` but omits the five target procedures. `exportToolSchemas`
  (`src/farmbench/tools/registry.ts#exportToolSchemas`) uses the same
  description, and the `action` property is an unconstrained `string`.
- **Impact:** an agent reading the tool contract cannot discover the procedure
  vocabulary; it can only stumble on it from outside knowledge or a raw
  transcript. This is material agent friction for the whole persona, even though
  dispatch accepts the names.
- **Fix:** add the six names to `MANAGE_LIVESTOCK_ACTIONS` and to the
  `manage_livestock` description; optionally add an `enum` of the action values
  to the exported schema (matching `manage_poultry`'s closed action enum, tested
  in `v6-livestock-physiology.test.ts`).
- **Regression — positive:** `manage_livestock` description/enum contains
  `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `pen_cleaning`, and a
  schema-level test sees them.
- **Regression — negative:** the existing valid action set (e.g. `inspect`) is
  unchanged and every advertised action still dispatches.

### RP-05 (Medium) — Procedure pricing multiplier is not applied at every sale outlet

- **Evidence class:** `source-verified`.
- **Where:** `procedureAdjustedSaleCents` is called only from
  `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`
  (line 2660) and `#sellLivestock` (line 2847). `cull_livestock`
  (`src/farmbench/tools/registry/animal-care.ts` line 1085) uses
  `defaultCullPriceCentsPerHead`; `auction`
  (`src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
  line 142) has condition/genetics only; `send_to_processing`
  (`src/farmbench/tools/registry/markets.ts` lines 2187-2205) uses
  `cullQuoteForHerd` for beef/dairy but a flat price/grade for spent hens and
  sheep. `livestockSaleGate` computes `procedureMultiplier` (line 517) but no
  outlet reads the field.
- **Impact:** a complication docks the live-head sale price but not the cull,
  auction or layer/sheep processing price; a clean history earns a premium at
  only two outlets, contradicting the published "every outlet prices a herd with
  the procedure history" contract.
- **Fix:** apply `procedureSaleMultiplier` in `defaultCullPriceCentsPerHead`
  consumers (`animal-care.ts` cull_livestock), `auctionBookValueCentsPerHead`,
  and the layer/sheep branches of `send_to_processing`; or make every outlet go
  through one `procedureAdjustedSaleCents` helper and consume
  `livestockSaleGate.procedureMultiplier` instead of recomputing.
- **Regression — positive:** the same herd's quoted price at
  `manage_livestock action=sell`, `cull_livestock`, `auction` and
  `send_to_processing` moves in the same direction after a clean vs complicated
  history (same multiplier).
- **Regression — negative:** a herd with a single clean record still prices at
  the neutral base when the base is otherwise unchanged, and the multiplier
  stays bounded to `[0.97, 1.03]`.

### RP-06 (Low) — Routine operator availability/employment not checked

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill`
  returns `worker.skill` from `state.labour.workers` without checking
  `employed`; `routineProcedureQualified` (lines 158-173) checks the
  certificate/specialty but not `workerAvailable`, unlike
  `stockOperatorQualified` (line 138), which does.
- **Impact:** a fired, injured, ill, time-off or fatigued worker id can still be
  named to perform a procedure (bypassing the crew availability constraint),
  though the action still costs cash and requires the skill/specialty.
- **Fix:** in `routineProcedureQualified` (and a new availability check in
  `routineOperatorSkill` or before `applyRoutineProcedure`), call
  `workerAvailable(worker, worker.shiftHours)` and require `worker.employed`;
  return `OPERATOR_NOT_QUALIFIED` (or `OPERATOR_UNAVAILABLE`) with the real
  `enablingTool`.
- **Regression — positive:** a fired or injured high-skill worker fails the
  procedure and the message names the enabling crew tool.
- **Regression — negative:** an employed, rested stockperson with the right
  skill still succeeds.

### RP-07 (Low) — Routine procedures bypass the direct-chore phase allowance

- **Evidence class:** `source-verified`.
- **Where:** `DIRECT_LIVESTOCK_CHORE_ACTIONS`
  (`src/farmbench/tools/livestock/registry-livestock.ts` lines 225-252) omits
  `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` and `pen_cleaning`, so
  `chargeDirectChore` (line 355) never calls `recordDirectHerdChore`. The
  published `HERD_CHORE_PHASE_CAP` (8) and overtime pricing therefore do not
  apply to procedures, although `lat.md/scheduler.md` describes routine care
  through `manage_livestock` as using the same allowance.
- **Impact:** the anti-exploit phase capacity check is bypassed. The practical
  exploit is bounded (one same-procedure record per day per herd, and only six
  procedure kinds), so severity is Low.
- **Fix:** add the six procedure ids to `DIRECT_LIVESTOCK_CHORE_ACTIONS`, or
  document explicitly in `lat.md` that procedures are excluded from the direct
  chore allowance.
- **Regression — positive:** the ninth direct livestock chore in a phase
  charges `herdChoreOvertimeCostCents()` and reports `choreCapacityBound`.
- **Regression — negative:** the first eight chores in a phase are free.

## Suggested fix order

1. RP-04 (discoverability is the persona's first blocker).
2. RP-02 (follow-up deadline is the advertised complication mechanic).
3. RP-05 (uniform sale pricing).
4. RP-03, RP-06, RP-07 (Low hygiene).

## Implementation status

Implemented on 2026-12-31. All six open findings are **Implemented and verified**; RP-01 was re-verified as still resolved. Verification used the new targeted suite `tests/unit/agent-readiness-v6-routine-procedures.test.ts` (14 cases, all passing) plus the existing procedure/auction/processing suites listed below.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| RP-01 | Resolved | Re-verified resolved | No change needed: `procedureAdjustedSaleCents` / `procedureSaleMultiplier` live in `registry-livestock.ts#sellLivestock` and `livestock-cull-quote.ts#cullQuoteForHerdState`; `SKILL_TOO_LOW` still names `train_worker`; caller skill remains rejected/ignored rather than honoured | `tests/unit/v6-livestock-physiology.test.ts` (procedure history feeds welfare/multiplier), `tests/unit/agent-readiness-v6-routine-procedures.test.ts` (RP-03/RP-05/RP-06) |
| RP-02 | Medium | Implemented and verified | `engine/routine-husbandry.ts`: `followUpCompletedDay`, `outstandingProcedureFollowUps`; `tools/livestock/registry-livestock-husbandry.ts`: `followUpRoutineProcedure`, `follow_up` in `HUSBANDRY_ACTION_HANDLERS`; `engine/observe.ts`: `v6.procedure` now carries `followUpProcedureId`, `followUpDueDay`, `followUpOutstanding`, `withdrawalTicks`, `complicationCostCents`; `engine/observe-alerts.ts`: `domainObservationAlerts` emits `procedure:follow_up:<herd>` alert naming `manage_livestock action:follow_up`; `tools/registry/foundation.ts`: `get_herd_status` withdrawal block publishes `followUpDueDay`/`followUpProcedureId`/`followUpCount`; `tools/livestock/livestock.ts`: description documents `follow_up`; `tools/livestock/registry-livestock.ts`: `follow_up` in `MANAGE_LIVESTOCK_ACTIONS` | RP-02 positive: seeded complication publishes `followUpDueDay`, `get_herd_status` shows it, alert exists, `manage_livestock action=follow_up` clears it and a repeat returns `PRECONDITION_FAILED`; negative: clean procedure has no deadline/alert |
| RP-03 | Low | Implemented and verified | `tools/livestock/registry-livestock-husbandry.ts`: deleted swine `WRONG_SPECIES` precheck so `applyRoutineProcedure` owns `SPECIES_NOT_ALLOWED`; `engine/routine-husbandry.ts`: `procedureSequenceFromId` replaces trailing-digit regex and trusts `procedureSequence` high-water | RP-03 positive: swine `dehorn` returns `SPECIES_NOT_ALLOWED` with no cash/record; hyphenated `H-1-2` advances `procedureSequence` with unique ids; negative: fresh herd starts at sequence 1 |
| RP-04 | Medium | Implemented and verified | `tools/livestock/registry-livestock.ts`: `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `follow_up` added to `MANAGE_LIVESTOCK_ACTIONS` (now 69); `tools/livestock/livestock.ts`: routine-procedure names and follow-up action added to `manage_livestock` description; generated action enum follows `ALL_MANAGE_LIVESTOCK_ACTIONS`; `lat.md/tool-plumbing.md` count updated | RP-04 positive: `MANAGE_LIVESTOCK_ACTIONS` and exported schema enum/description contain all procedure names; negative: `inspect`/`sell` still present, unknown prose absent |
| RP-05 | Medium | Implemented and verified | `engine/livestock-processing.ts#auctionLotPricing`: applies `procedureSaleMultiplier`; `tools/registry/markets.ts#send_to_processing`: meat and spent-hen branches use `procedureAdjustedSaleCents(..., procedureSaleMultiplier)`; `tools/livestock/registry-livestock-depth.ts#processor_delivery`: applies `procedureAdjustedSaleCents`; `tools/registry/animal-care.ts#process_livestock`: applies `procedureAdjustedSaleCents`; `cull_livestock` and `sell` already used the same helper | RP-05 positive: clean vs complicated history moves `cullQuoteForHerdState`, `auctionLotPricing`, `send_to_processing` spent-hen payout in the same direction; negative: multiplier remains bounded `[0.97, 1.03]` |
| RP-06 | Low | Implemented and verified | `engine/routine-husbandry.ts`: `routineOperatorAvailable` called in `applyRoutineProcedure`; `routineProcedureQualified` now also checks `workerAvailable(worker, worker.shiftHours)` (employed/injury/illness/time-off/fatigue) | RP-06 positive: fired high-skill worker -> `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce`; negative: employed certified worker still succeeds |
| RP-07 | Low | Implemented and verified | `tools/livestock/registry-livestock.ts`: `DIRECT_LIVESTOCK_CHORE_ACTIONS` now includes `dehorn`, `castrate`, `hoof_trim`, `dental`, `pen_cleaning` (and already had `tag_id`) | RP-07 positive: ninth direct chore (`hoof_trim`) reports `choreCapacityBound` and `overtimeCents > 0`; negative: first chore reports `directCharge: true`, `choreCount: 1`, `overtimeCents: 0` |

### Intentional behaviour changes

- A routine complication now has an actionable follow-up deadline (`followUpDueDay`) surfaced in `get_observation`, `get_herd_status`, and a domain alert; `manage_livestock action=follow_up` clears it at no cash fee and stamps `followUpCompletedDay`.
- Every live-animal and carcass outlet now applies the same bounded procedure-history multiplier (`cull_livestock`, `sell`, `auction`, `processor_delivery`, `send_to_processing`, `process_livestock`).
- A named routine operator must be an available, employed worker; unknown operator ids still fall through to `SKILL_TOO_LOW` (preserving the existing recovery message).
- Swine species rejection now uses the engine's single `SPECIES_NOT_ALLOWED` code instead of the old `WRONG_SPECIES` precheck.
- The five routine procedures and `pen_cleaning` now consume the direct-chore phase allowance.

### Verification commands run

- `bun test tests/unit/agent-readiness-v6-routine-procedures.test.ts` — **14 pass, 0 fail**.
- `bun test tests/unit/agent-readiness-v6-conception-weaning.test.ts tests/unit/v6-livestock-physiology.test.ts` — **38 pass, 0 fail**.
- `bun test tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts` — **11 pass, 0 fail**.
- `bun test tests/entity-ids.test.ts tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts` — **19 pass, 0 fail**.
- `bun test tests/unit/husbandry-pen-cleaning.test.ts` — **1 pass**.
- `bun test tests/unit/w1-routine-skill.test.ts tests/unit/engine/animal-care-expansion.test.ts` — **4 pass, 5 fail** on a pre-existing shared-tree schema rule that rejects the legacy `skill` argument as an additional property in `manage_livestock` (the tests pass `skill: 1`); no coarse routine-procedure logic is involved. This is outside the six findings and was not modified.
- `bunx biome check <touched files>` — no errors in the touched/added test file or in the six changed engine/registry files; the two pre-existing `assist/source/organizeImports` diagnostics in `observe.ts` and `observe-alerts.ts` remain from the shared tree.
- `lat check` — reports 300 pre-existing broken links/anchors across unrelated lat.md files; the edited line in `lat.md/tool-plumbing.md` is clean.

