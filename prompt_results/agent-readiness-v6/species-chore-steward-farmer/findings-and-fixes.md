# Findings and fixes — species-chore steward (76)

Ranked per prompt §6. Every finding: exact file/symbol fix + proposed positive (+)/negative (−) regressions. All **source-verified** unless noted. No source was modified in this audit.

## F1 (High) — Guardian walk is inert unless the dog is predation-registered and assigned; no rejection or disclosure
- Evidence: `performSpeciesChore` walk branch (`src/farmbench/engine/species-husbandry.ts:453-481`) stamps `predation.guardianWalk*` only when `herd.predation!==undefined`; `guardianWalkReduction:590-600` reads only that stamp; `predationRisk:403-417` filters legacy `guardian_dog` controls and otherwise consumes only `assignedGuardianReduction`. Prompt F1 wording (walk writes a filtered control) is **historical** — current code writes no control; the dead-path substance remains.
- Fix: in `performSpeciesChore` walk branch, if `herd.predation===undefined` return `{ok:false, code:'PRECONDITION_FAILED', data:{reason:'register predation on the dog herd first', enablingTool:'manage_predation action=register'}}` before charging; and in `tools/registry/species-husbandry.ts:47-48` description add the sequence "register dog with manage_predation, walk, then assign_guardian". (Alternative acceptable fix: make `guardianWalkReduction` fall back to `speciesDetail.lastGuardianWalk*` — pick one authority, do not keep both stamps divergent.)
- Proposed regressions: (+) register predation on dog → walk → `assign_guardian` to sheep herd → `predationRisk` probability < unassigned baseline and `guardianWalkEfficacyPct>0`. (−) walk unregistered dog → `PRECONDITION_FAILED`, cash/health/stamps unchanged, enablingTool named.

## F2 (Medium) — Published intervals unenforced; chores bypass crew capacity (direct-charge)
- Evidence: `SPECIES_CHORES` intervals (`species-husbandry.ts:177-241`) are used by alerts/Night only; `performSpeciesChore:296-314` checks only same-tick/same-day and cash. No `recordDirectHerdChore`/phase-cap consumption (contrast herd-work path).
- Fix: in `performSpeciesChore`, compute `lastChoreOrdinal(detail,choreId)` (existing helper :122) and reject `now-last < intervalDays` (when last exists) with `PRECONDITION_FAILED` + `dueDay`; route labour through the herd-work phase allowance (`recordDirectHerdChore`/`herdChoreOvertimeCostCents` in `engine/herd-work.ts`) or explicitly document cash-only labour in the tool description and deduct owner/worker hours.
- Regressions: (+) chore at/after interval succeeds and posts once. (−) `hoof_check` on day+1 after a successful call → `PRECONDITION_FAILED`, state unchanged; chore beyond phase cap → overtime priced or qualified-operator rejection, never silent free capacity.

## F3 (Medium) — Orientation truncation: `get_species_status` hides unregistered herds and due list; projection capped at 8
- Evidence: registry invoke filters `speciesDetail!==undefined` and returns `due` as a count (`tools/registry/species-husbandry.ts:94-105`); `speciesChoreProjection` slices to `MAX_SPECIES_CHORE_PROJECTION=8` (`species-husbandry.ts:768-792`) with no total/cursor.
- Fix: `get_species_status` include eligible unregistered herds (`detailKindFor(herd.speciesId)!==null`) with `registered:false`, and return `dueChores: speciesChoreProjection(state)` plus `dueTotal`; raise/parameterize projection cap with a `truncated` flag.
- Regressions: (+) 12-herd farm status lists all 12 herds and ≥9 due chores discoverable (page/total). (−) empty livestock → `herds:[]`, `due:0`, no crash.

## F4 (Low) — Stale tool description contradicts egg-lot behavior and omits yard chores
- Evidence: description "collect_eggs (counting only, no saleable lot)" (`tools/registry/species-husbandry.ts:47-48`) vs lot creation (`species-husbandry.ts:415-444`); `repair_yard`/`water_yard` absent from description though in `SPECIES_CHORES`.
- Fix: update description to "collect_eggs books accrued units into a saleable graded EGG-CHORE lot at EGG_CENTS_PER_DOZEN; also repair_yard, water_yard".
- Regressions: (+) description text contains saleable-lot + yard chores (schema snapshot test). (−) unknown chore still `UNKNOWN_TASK`.

## F5 (Medium) — Small layer flocks can never collect eggs (dozen floor)
- Evidence: `dozens=min(floor(stock/12), floor(layingHead*0.08*100/100))` (`species-husbandry.ts:389-399`) ⇒ `layingHead≤12` ⇒ cap 0 ⇒ `INSUFFICIENT_PRODUCTION` forever, while Night accrual is 0.85/head/day. Source-derived impossibility for ≤12 hens.
- Fix: accumulate fractional dozens on the detail seam (e.g. `eggDozenCredit` += stock/12) and book when credit ≥1, or allow partial-dozen lots with pro-rated value; keep the anti-mint stock cap.
- Regressions: (+) 10-hen flock collecting daily books ≥1 dozen within 2 days, total booked ≤ accrued. (−) collecting with zero accrued stock still `INSUFFICIENT_PRODUCTION`, no lot minted.

## Confirmed-closed / non-findings (source-verified)
- `advanceSpeciesChoresNight` has a live caller on both owner-only and hired paths (`labor-system.ts#runNightDomainPasses:845`, callers :932/:1425).
- `EGG_CENTS_PER_DOZEN` single authority shared by chore and automation (`automation-effects.ts:52`, `species-husbandry.ts:424`) — but see stage 07: sharing a price constant does not prove profitability.
- Repeat registration, same-tick double chore, withdrawal-blocked egg collection, and dead-dog walk all fail with unchanged state.
