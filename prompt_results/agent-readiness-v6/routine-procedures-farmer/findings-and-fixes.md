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

