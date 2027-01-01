# Findings and fixes — conception-to-weaning farmer

Re-derived on 2026-12-29 from the current tree; evidence classes are
**source-verified** unless noted. No fixed-seed runtime probe was authorized.

## Ranked summary

| Id | Severity | Finding | Primary symbol |
|---|---|---|---|
| F-01 | **Critical** | Weaning (and rebreeding/`growth_curve`) read the dam clock `HerdState.daysSinceBirth`, which unassisted Night calving never sets; a standard purchased cow/sheep herd cannot wean | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` |
| F-02 | High | Weaning actions are unadvertised: `wean`/`wean_calves` are absent from `MANAGE_LIVESTOCK_ACTIONS` and the `manage_livestock` description | `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` |
| F-03 | Medium | Provider-facing closed schema omits breed levers (`heatDetection`, `nitrogenTankLevelPct`, `technicianId`, `breedingSpecies`, echo-only `sireBirthWeightKg`/`gestationDays`) and shelter/lambing args | `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS`; `#fallbackArgKeysFor` |
| F-04 | Medium | `schedule_sync_protocol` description says "Timed AI resolves on the next Night"; real resolution is `startedDay + daysToAi` (7/10/14) | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` |
| F-05 | Medium | A freshly bred cow cannot be weaned inside the 365-day horizon: 283 gestation + 180 min wean age = 463 days | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`; `src/farmbench/engine/livestock-growth.ts#WEAN_MIN_AGE_DAYS` |
| F-06 | Medium | `give_colostrum` is provider-visible before the farm owns livestock and returns `UNKNOWN_ID` unhelpfully | `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| F-07 | Low | `send_to_processing` description promises `headCount (or head)` but the handler reads only `headCount` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` |
| F-08 | Low | No alert fires when the 7-day `assist_birth` window opens; calving alert names `get_herd_status` | `src/farmbench/engine/observe-alerts.ts` (`calving:` alert) |
| F-09 | Low | `forecastOnly` `parturition` rows are never retired; `calvingDue` can show the oldest stale due date on rebreeding and `scheduled` grows per breeding | `src/farmbench/engine/observe-views.ts` (calvingDue lookup); `breedLivestock` |
| F-10 | Low | `HerdState.weanedHead` is not bounded by `assertLivestock` (capped at read time only) | `src/farmbench/engine/state/invariants-livestock.ts#assertHerdDepth` |

## F-01 (Critical) — Unassisted calving leaves the young-stock age unusable

**Evidence (source-verified).** `advanceHerdGestation`
(`src/farmbench/engine/livestock-breeding.ts:241`) adds `head` and clears
`breeding` at `daysBred >= gestationDays`, and returns no age patch.
`advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:731`) computes
`daysSinceCalving` from `colostrum.lastBirthYearIndex/lastBirthDay` (lines
801–824), uses it for `newbornAgeDays`/`newbornExpiryAgeDays`, but
`nextDaysSinceBirth` only increments an existing field (lines 1039–1042) — so a
herd bought without an age keeps `daysSinceBirth === undefined`. The catalog
entries for `beef_cow_calf`, `dairy_cow` and `sheep` supply neither `adult` nor
`purchase_age_days`, so `buy_livestock` leaves `daysSinceBirth` unset
(`registry-livestock-sales.ts` age computation). `weanFollowup`
(`registry-livestock-followups.ts:1536`) uses `herd.daysSinceBirth ?? 0`; age 0
fails `weanEligibility`. `growth_curve`
(`registry-livestock-depth.ts:201`) and `breedLivestock`'s rebreeding wait
(`registry-livestock-husbandry.ts:289`) use the same field. By contrast, manual
`parturition` (`registry-livestock-husbandry.ts:1572`) and `assist_birth`
(`registry-livestock-husbandry.ts:896`) explicitly write `daysSinceBirth: 0`, so the same calving outcome
behaves differently depending on which path produced it.

**Fix.** Add one shared helper (e.g.
`youngStockAgeDays(herd, clock)` in `livestock-nutrition.ts` or
`livestock-breeding.ts`) that derives the calf age from the persisted calving
stamp (`colostrum.lastBirthYearIndex/lastBirthDay`, falling back to
`lastFarrowing*` then `daysSinceBirth` for legacy states). Use it in:
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup`
  (`ageDays`) and `animal-care.ts` process-livestock wean gate;
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (`growth_curve` ageDays);
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`
  and `pregnancyCheckLivestock` (`rebreedingStatus` daysSinceBirth);
- alternatively, stamp the calving date onto a dedicated persisted field that
  both the tick and the tools read.

Also replace the age-weight fallback in `animal-care.ts` so a mature herd's
`avgWeightKg` cannot be read as a 180-day calf.

**Positive regression.** `invokeTool('manage_livestock', state, {action:'wean',
herdId, headCount:1})` after a Night calving that came from
`advanceHerdForTick` with a `beef_cow_calf` herd returns `WEAN_NOT_READY`
before day 180 and `OK` (weanedHead=1) once `colostrum.lastBirthDay` is 180
days old.

**Negative regression.** An explicit attempt to override the clock —
`{action:'wean', daysSinceBirth: 180, weightKg: 250}` — still returns
`WEAN_NOT_READY` with `ignoredArgs` before the persisted calving date is 180
days old.

## F-02 (High) — Weaning actions are unadvertised

**Evidence (source-verified).** `MANAGE_LIVESTOCK_ACTIONS` (31 entries) ends at
`pen_cleaning` and does not contain `wean` or `wean_calves`; the
`manage_livestock` description in `livestockToolEntries` likewise never
mentions weaning (`parturition (assist)` only). `FOLLOWUP_ACTION_HANDLERS`
does contain both keys. The provider schema has no action enum, so an agent
that already knows the word can call it; nothing in the public surface teaches
it.

**Fix.** Add `'wean'` (and optionally `'wean_calves'`) to
`MANAGE_LIVESTOCK_ACTIONS`, mention `wean (headCount) → weanedHead +
weaned premium` in the `manage_livestock` description, and reference the sale
product (`beef-calf` / `lamb` / `piglet`) so the agent sees the follow-on.

**Positive regression.** A schema-surface test asserts
`MANAGE_LIVESTOCK_ACTIONS` includes `wean` and the `manage_livestock` description
mentions weaning; a provider-schema check confirms `manage_livestock` accepts
`action=wean` with `headCount`.

**Negative regression.** No duplicate `wean` tool is registered; an unknown
action is still rejected without state mutation.

## F-03 (Medium) — Provider schema misses breed levers

**Evidence (source-verified).** `fallbackInputSchema`
(`src/farmbench/tools/registry.ts:449`) is closed (`additionalProperties:
false`). `fallbackArgKeysFor('manage_livestock')` unions the raw tool key table,
`COMMON_TOOL_ARG_KEYS`, and `V6_MANAGE_LIVESTOCK_ACTION_KEYS`; none of
`heatDetection`, `nitrogenTankLevelPct`, `technicianId`, `breedingSpecies`,
`sireBirthWeightKg`, `gestationDays`, `pensReady`, `iodineStocked` occurs in
`src/farmbench/tools/input-schema-fallbacks.ts` (verified by grep). Dispatch
validation uses `ALL_TOOL_ARG_KEYS`, which does contain them, so a call that
bypasses the exported schema still runs; but the provider-visible schema
cannot express them. `heatDetection` and `nitrogenTankLevelPct` directly change
`conceptionProbability`.

**Fix.** Add the missing handler keys to `CROSSFIX_HANDLER_ARG_KEYS['manage_livestock']`
(or a dedicated `REPRODUCTION_HANDLER_ARG_KEYS` entry) so both
`fallbackArgKeysFor` and the dispatch schema agree. Keep the ignored
`gestationDays`/`sireBirthWeightKg` echo keys declared so agents can see they
are accepted but ignored.

**Positive regression.** `exportToolSchemas()` for `manage_livestock` includes
properties `heatDetection`, `nitrogenTankLevelPct`, `technicianId`,
`sireBirthWeightKg`, `gestationDays`; `validateToolArgs` accepts them and the
handler reads `heatDetection`/`nitrogenTankLevelPct`.

**Negative regression.** An unknown key (e.g. `sireGenomeMagic`) is still
rejected by the closed provider schema; there is no duplicate property from
casing aliases.

## F-04 (Medium) — Misleading timed-AI description

**Evidence (source-verified).** `advancedReproductionToolEntries`
(`src/farmbench/tools/registry/advanced-reproduction.ts:26`) says "Timed AI
resolves on the next Night". `scheduleSyncProtocol`
(`src/farmbench/engine/advanced-reproduction.ts:159`) stores `aiDay =
startedDay + SYNCH_PROTOCOLS[protocol].daysToAi` (7/10/14), and
`advanceReproductionNight` (line 252) only acts when `now >= due`.

**Fix.** Reword the description to: "Timed AI resolves on the protocol's
published AI day (ovsynch 10, presynch 14, co_synch 7 days after scheduling) at
Night; `get_advanced_reproduction_status` reports the due date."

**Positive regression.** A description/contract test checks the phrase matches
the `daysToAi` values; a fixed-seed probe shows a protocol scheduled on day 1
does not resolve on day 2 for ovsynch (aiDay=11).

**Negative regression.** Scheduling a second protocol before the first is
completed still returns `PRECONDITION_FAILED` non-destructively.

## F-05 (Medium) — Bovine chain exceeds the 365-day horizon

**Evidence (source-verified arithmetic).** `BREEDING_WINDOWS.cow.gestationDays
= 283`; `WEAN_MIN_AGE_DAYS.beef_cow_calf = 180` (and `dairy_cow` 180).
283 + 180 = 463 > 365. A fresh breeding on day 1 cannot reach a weaned state
inside one season; only a `buy_livestock` purchase with `daysBred` near term,
or sheep (`147+90=237`) / swine (`114+21=135`), can complete the chain.

**Fix (scenario/docs, not engine).** Either document that the cow-calf
conception-to-weaning persona starts from a late-gestation purchase (or runs a
multi-year horizon), or seed the opening state with late-gestation cows so the
365-day narrative is coherent. Do not shorten `BREEDING_WINDOWS` or
`WEAN_MIN_AGE_DAYS` without a calibration review.

**Positive regression.** A scenario fixture with a bred cow at `daysBred=270`
reaches calving on day ~13 and weaning eligibility at day ~193 within 365 days.

**Negative regression.** A day-1 fresh breeding on `beef_cow_calf` must still
require 463 days (no premature wean on the same state).

## F-06 (Medium) — `give_colostrum` visible before ownership

**Evidence (source-verified).** `LIVESTOCK_ONLY_TOOLS`
(`src/farmbench/tools/registry.ts:1079`) omits `give_colostrum`; the
`foundationToolEntries` entry has no `available` predicate and phase `*`. On a
farm with `state.livestock.length === 0`, `availableToolsForState` still returns
it, and a call returns `UNKNOWN_ID` from `manageLivestock`'s herd lookup.

**Fix.** Add `give_colostrum` to `LIVESTOCK_ONLY_TOOLS`. Optionally give the
tool a clearer `PRECONDITION_FAILED` + `enablingTool: buy_livestock` message
when no herd exists rather than a bare `UNKNOWN_ID`.

**Positive regression.** After purchase, `give_colostrum` is in
`availableToolsForState`; before purchase it is not, and any direct dispatch is
refused with a non-destructive error.

**Negative regression.** With a herd present, a herd id outside the available
set still returns `UNKNOWN_ID` naming available ids.

## F-07 (Low) — `send_to_processing` "or head" is false

**Evidence (source-verified).** Description
(`src/farmbench/tools/registry/markets.ts:1885`) says "Pass headCount (or
head)". The handler reads `numberArg(input, 'headCount', 0)`
(`markets.ts:1905`) and never reads `head`; `head` is in the provider schema
(raw tool keys) so `{head:5}` yields `VALIDATION_ERROR` (headCount 0).

**Fix.** Read `numberArg(input,'headCount', numberArg(input,'head',0))` (mirror
`sellLivestock`/`process_livestock`), or remove the "(or head)" claim.

**Positive regression.** `{species:'beef_cow_calf', head:1}` settles one head
(or is rejected for the correct gate, not for headCount=0).
**Negative regression.** A non-integer `head` is rejected non-destructively.

## F-08 (Low) — No assist-window alert

**Evidence (source-verified).** `observe-alerts.ts` emits the `calving:` alert
at `daysRemaining <= 14` (enabling tool `get_herd_status`) and no alert at the
7-day `assist_birth` boundary. `get_herd_status` carries `CALVING_RISK` with
`requires: 'assist_birth'` only when the sire weight is unknown.

**Fix.** Add an alert at `daysRemaining <= 7` with
`enablingTool: 'manage_livestock'`, `requires: 'assist_birth'`, high severity;
also emit it when the sire weight is known but the risk is watch/severe.

**Positive regression.** With a bred herd at `daysBred = gestationDays - 6`,
`buildObservation` contains the assist-window alert whose enabling tool is
`manage_livestock`.
**Negative regression.** At 8 days the alert is absent; at 20 days neither
alert fires.

## F-09 (Low) — Stale `forecastOnly` calving rows

**Evidence (source-verified).** `breedLivestock` appends
`BREED-<herdId>-<year>-<day>` and never removes it; the observation lookup
(`observe-views.ts` ~6360) uses `state.scheduled.find(...)`, returning the
oldest matching item. A second breeding (after the first calving) therefore
reports the old due date, and `state.scheduled` grows one row per breeding.

**Fix.** Delete the herd's `forecastOnly` `parturition` row in
`advanceHerdGestation` when calving fires (or overwrite it in `breedLivestock`
with the latest due date), and have `calvingDue` select the latest upcoming
row.

**Positive regression.** After calving and a second breeding, `calvingDue`
equals the second `BREED-` due date and only one row exists for the herd.
**Negative regression.** No unrelated scheduled items are removed.

## F-10 (Low) — `weanedHead` is not invariant-bounded

**Evidence (source-verified).** `assertHerdDepth` validates
`newbornHead` (≥0) but has no check for `weanedHead`; only `liveWeanedHead` caps
it at read time. A corrupted or forged state can persist `weanedHead > head`.

**Fix.** In `assertHerdDepth`, assert `weanedHead` is a non-negative safe
integer `<= herd.head`.

**Positive regression.** A state with `head=5, weanedHead=5` passes; a
round-trip with `weanedHead=6` fails with a `TypeError`.
**Negative regression.** A herd with `weanedHead` absent remains valid.

## Re-audit guard status

- **C-01 (`mortalityCheck` stub)** — **Resolved (source-verified).**
  `rg mortalityCheck src tests` returns only a comment at
  `src/farmbench/engine/livestock-tick.ts:3`. Live neonatal mortality runs
  `colostrumMortalityInputs` → `herdSufficiency.neonatalMortality` →
  `settleMortality` → `dailyMortality`; the dam-disease leg is also in
  `advanceHerdForTick`. `updateLivestockExtended` remains a legacy test-only
  helper with no `src/` caller. No shim remains.
- **C-02 (`calvingDue` dueDay/dueYearIndex with forecastOnly)** — confirmed
  present in `observe-views.ts` and `foundation.ts`; not re-reported.
- **C-04 (scratch files)** — outside this audit's source lens; not assessed.

## Implementation status (2026-12-30)

All findings **F-01..F-10** are **Implemented and verified**. Regression coverage
lives in `tests/unit/agent-readiness-v6-conception-weaning.test.ts` (21 passing
tests) in addition to the re-run of
`tests/unit/entity-readiness/animals-beef-cow-calf.test.ts`,
`tests/unit/agent-readiness-v6-breeding-genetics.test.ts` and
`tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts`.

| Id | Sev | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts` (`youngStockAgeFor`, `youngStockWeightKg`); `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`weanFollowup`); `src/farmbench/tools/registry/animal-care.ts` (`processLivestock`); `src/farmbench/tools/livestock/registry-livestock-depth.ts` (`manageLivestockDepth`); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`breedLivestock`, `pregnancyCheckLivestock`) | `F-01 young-stock age reads the persisted birth stamp` — 179d refused, 180d accepted, forged `daysSinceBirth`/`weightKg` ignored, `growth_curve` age 45 after calving | Weaning, `growth_curve` and rebreeding now measure the calf's persisted birth/farrowing stamp (with growth-curve weight for stamped calves) instead of the mature dam's `daysSinceBirth`/`avgWeightKg`; legacy stamp-less herds keep the old fallback |
| F-02 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts` (`MANAGE_LIVESTOCK_ACTIONS`); `src/farmbench/tools/livestock/livestock.ts` (`livestockToolEntries` description); `src/farmbench/tools/input-schema-fallbacks.ts` (`V6_MANAGE_LIVESTOCK_ACTION_KEYS`) | `F-02 weaning and lambing actions are advertised` — enum contains `wean`/`wean_calves`/`lambing_prep`, description names weaning and `beef-calf`, schema validates `action=wean`, unknown action still rejected | `wean`, `wean_calves` and `lambing_prep` are now advertised on `manage_livestock` |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`CROSSFIX_HANDLER_ARG_KEYS.manage_livestock`, `V6_MANAGE_LIVESTOCK_ACTION_KEYS`) | `F-03 provider schema admits breeding/shelter/lambing levers` — exported schema exposes `heatDetection`, `nitrogen_tank_level_pct`, `technicianId`, `sireBirthWeightKg`, `gestationDays`, `pensReady`, `iodineStocked`, `shelter_kind`; validation accepts the call and rejects `sireGenomeMagic` | Provider schema now admits technician/sire/gestation/shelter/lambing arguments (with one spelling per alias pair) |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/advanced-reproduction.ts` (`advancedReproductionToolEntries`) | `F-04 timed-AI description agrees with protocol daysToAi` — description names `7/10/14-day`, never `next Night`; `SYNC_PROTOCOLS` confirms 10/14/7 | Description now matches the published AI dates (code behaviour unchanged) |
| F-05 | Medium | Implemented and verified | `lat.md/livestock-systems.md` (`Weaning and young-stock sale`) | `F-05 bovine conception-to-weaning horizon` — pre-bred `daysBred=270` cows calve at day 13 and can wean at day 193 ≤ 365; day-1 fresh breeding still needs > 365 | Documented the 463-day bovine chain and the pre-bred-purchase/sheep/swine workaround; no gestation/wean thresholds shortened |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/registry.ts` (`LIVESTOCK_ONLY_TOOLS`) | `F-06 give_colostrum is herd-gated` — hidden with `livestock: []`, visible after `buy_livestock`, direct dispatch non-destructive | `give_colostrum` is now herd-gated like the other nine livestock-only tools |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/markets.ts` (`marketsToolEntries` `send_to_processing` handler) | `F-07 send_to_processing honours the head alias` — `{head:1}` passes validation and reaches the gate; `head:1.5` returns `VALIDATION_ERROR` without mutation | `send_to_processing` now reads `head` as a `headCount` fallback |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`enterpriseAlerts`) | `F-08 assist-window alert fires at seven days` — alert at 6 days, absent at 8 and 20 days, enabling tool `manage_livestock` | New high-severity `calving:<herd>:assist` alert when the 7-day `assist_birth` window opens |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`breedLivestock` replaces prior forecast row); `src/farmbench/engine/livestock.ts` (`createLivestockSystem` retires resolved rows); `src/farmbench/engine/observe-views.ts` (`calvingDue` picks latest due row) | `F-09 stale forecast-only calving rows are retired` — Night calving removes the forecast row; rebreeding leaves one row; `calvingDue` reports the latest | Rebreeding replaces the herd's `forecastOnly` parturition row instead of accumulating; a resolved pregnancy retires it |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-livestock.ts` (`assertHerdDepth`) | `F-10 weanedHead is invariant bounded` — `weanedHead=head` passes, `weanedHead>head` throws `TypeError` | Invariants now reject `weanedHead` above live head or non-integer/negative values |

Re-audit guards remain unchanged: `mortalityCheck` is still absent from
`src/` and `tests/` (C-01 resolved); `calvingDue.dueDay`/`dueYearIndex` with
`forecastOnly` remains present (C-02 resolved).
