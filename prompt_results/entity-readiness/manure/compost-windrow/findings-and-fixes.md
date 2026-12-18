# Findings and fixes: compost windrow

All findings below are **source-verified** against current `src/` (no runtime probe). Prior-report IDs are `historical` leads only.

## Severity ranking

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | CW-01, CW-02, CW-03 |
| Low | 3 | CW-04, CW-05, CW-06 |

---

## CW-01 (Medium) — Turn labour is unpaid until cure, never paid if the pile is not cured, and double-counted with the owner-hour gate

- **Where:** `src/farmbench/engine/manure-storage.ts#turnCompost` (`:936-982`, accumulates `labourHours += COMPOST_TURN_LABOUR_HOURS` but returns `costCents: 0`); the cure transition in `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` (`:650-677`) charges `labourHours × COMPOST_LABOUR_CENTS_PER_HOUR` once, guarded by `curedOnYearIndex === undefined`, where `labourHours = accumulated turn hours + COMPOST_CURE_LABOUR_HOURS`.
- **Why it matters:** three turns (1.5 h each) post no wages at turn time; the turn result reports zero cost. Wages are only booked when the 60-day cure completes, so an abandoned/uncured windrow owes no labour cost at all. Meanwhile `src/farmbench/tools/registry/manure-storage.ts#manureOwnerHourGate` / `#chargeManureOwnerHours` (`:76-117`) already consume 1.5 owner hours per turn from `extendedSystems.wellbeing.workedHoursToday`, so the same turn hours are gated as daily owner capacity and again charged as a wage at cure. This is the prior F-01/M-07 caveat, still open, now with the double-count explicit.
- **Exact fix:** in `manure-storage.ts#turnCompost`, post the 1.5 h turn wage immediately via `pay(..., costCents, 'labor')` using `COMPOST_LABOUR_CENTS_PER_HOUR` and stop accumulating turn wages into `labourHours`; keep `labourHours` only as a descriptive record. In `advanceManureStorageNight`, charge only `COMPOST_CURE_LABOUR_HOURS × COMPOST_LABOUR_CENTS_PER_HOUR` at cure. In `tools/registry/manure-storage.ts`, keep the owner-hour gate but stop re-charging the same hours as a second wage (or document the owner-hour stamp as capacity only, never a wage).
- **Positive regression:** three turns on distinct days debit 3 × (1.5 h × wage) at turn time and report non-zero `costCents`; cure debits exactly 2 h of wages once.
- **Negative regression:** an uncured abandoned windrow still carries its already-posted turn wages; re-running the cure Night cannot charge the turns or cure twice (`curedOnYearIndex` guard).

## CW-02 (Medium) — Windrows from sheep or guardian-dog herds can never be applied

- **Where:** `src/farmbench/engine/manure-storage.ts#dominantManureSpecies` (`:514-525`) returns the raw herd `speciesId` (e.g. `sheep`, `guardian_dog`), which is stored as `windrow.feedstockSpeciesId` at `#buildCompostPile` (`:897`, `:920`); `applyFinishedCompost` (`:1000-1005`) rejects with `UNSUPPORTED` when `manureProfileIdForSpecies` returns null. `src/farmbench/engine/manure-application.ts#manureProfileIdForSpecies` (`:448-452`) uses a fixed map (`swine`, `feedlot`, `beef_cow_calf`, `dairy_cow`, `layer`, `broiler`) that excludes `sheep` and `guardian_dog`/`dog`.
- **Why it matters:** `dailyManureKg` and `#calibratedSpecies` explicitly support sheep and guardian-dog manure generation, so a sheep-dominant or dog-dominant herd produces feedstock that can be built into a windrow but can never be returned to land. Mass is consumed from the facility and the windrow is stuck: the land-return half of the loop is dead for those herds.
- **Exact fix:** extend `MANURE_PROFILE_BY_SPECIES` in `manure-application.ts` with provisional `sheep` and `guardian_dog` mappings (e.g. onto `beef_solid_feedlot`), or make `#dominantManureSpecies` fall back to the lowest supported species with manure mass rather than a raw unsupported id. Either way `applyFinishedCompost` must not strand a cured windrow solely because of its feedstock species.
- **Positive regression:** a sheep-dominant herd builds and applies a cured windrow, mutating field N/P/K through `applySoilAmendment` and `calculateManureNutrients`.
- **Negative regression:** a genuinely unknown species still returns `UNSUPPORTED` before any cash/soil/windrow mutation.

## CW-03 (Medium) — No dated, non-destructive penalty for a missed turn or cure deadline

- **Where:** `src/farmbench/engine/manure-storage.ts#turnCompost` (`:936-982`) has only a 7-day cooldown (`PREREQUISITE`); `#manureAlerts` (`:1245-1266`) emits an undated `manure:turn_due:<id>` alert with `enablingTool: 'manage_manure'`; the Night cure transition (`:650-677`) simply never cures an under-turned/young pile. There is no `builtDay + COMPOST_CURE_DAYS` deadline, no dated notice and no fine. Contrast `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (`:628-709`), which posts a dated `MMP_ANNUAL_UPDATE_LATE` notice plus a once-only fine for the MMP deadline.
- **Why it matters:** the prompt's compliance stage requires a missed compost deadline to produce a specific, dated, non-destructive penalty with an actionable next tool. Today the only consequence is a silent loss of readiness and a low-severity alert; no money or compliance state changes, so the deadline is not "live" as a duty.
- **Exact fix:** add a published `COMPOST_TURN_DUE_DAYS` (7) and `COMPOST_CURE_DEADLINE_DAYS` derived from `builtYearIndex/builtDay + COMPOST_CURE_DAYS`; in `advanceManureStorageNight`, when an uncured windrow passes its turn/cure deadline, post a once-keyed fine to `fines`/`cash` and a dated notice with `code: 'COMPOST_TURN_OVERDUE'`, `day`, `yearIndex` and `enablingTool: 'manage_manure'`, mirroring `sweepMmpDeadlines`. Map the code in `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- **Positive regression:** a windrow left unturned past its deadline emits one dated notice and one fine, and `manage_manure action:turn` clears the overdue state.
- **Negative regression:** an on-schedule windrow (3 turns within 60 days) posts nothing, and re-running the same Night cannot fine twice.

## CW-04 (Low) — The windrow is a separate collection, not an exposed storage kind or a scout/status facility row

- **Where:** `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (`:89-93`) lists only `pit`, `lagoon`, `stockpile`; `tools/registry/manure-storage.ts#MANURE_ARG_SCHEMA.kind.enum` (`:40`) mirrors that three-way enum; windrows live in a separate `windrows` array (`:176`). `get_mmp_status` (`tools/registry/compliance.ts#get_mmp_status` handler via `#manureManagementStatus`) does not project windrows, and `scout_field` (`tools/registry/field-work.ts:699-737`) is pest/weed-only. Only `manage_manure action:status` (`:210-259`) and `observation.manureReadiness` (`engine/observe.ts:3882-3924`) disclose windrow state.
- **Why it matters:** stage 1 asks to verify `MANURE_STORAGE_KINDS` loads a compost entry and that `manage_manure`/`get_mmp_status`/`get_waste_status`/scouting expose it. The windrow is a valid but distinct bounded collection; an agent using any read other than `manage_manure status` cannot see it.
- **Exact fix:** either document the windrow as a distinct bounded collection in `lat.md/environmental-systems.md` (no code change), or add a `compost` kind to `MANURE_STORAGE_KINDS` plus the tool enum and project windrows into the MMP/scouting reads. Do not treat a windrow as a pit/lagoon/stockpile in capacity math.
- **Positive regression:** the doc and the status readout name the same collection, and an agent can locate an active windrow from at least two exposed reads.
- **Negative regression:** no code path charges an overflow fine to a windrow or counts its feedstock as a facility's `levelKg`.

## CW-05 (Low) — NAV prices facilities but not the windrow asset or its accrued labour liability

- **Where:** `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents` (`:46-58`) reduces only `manureStorage.facilities`; `engine/scoring.ts` (`:789`, `:995`) carries it inside the structures bucket. No `windrows` term exists, and the deferred turn-labour cost (CW-01) is not carried as a liability before cure.
- **Why it matters:** stage 9 asks that scoring include relevant assets and liabilities. A cured windrow holds `finishedKg` that reaches the field as nutrients/amendment, but while it sits in the collection it contributes zero NAV; an uncured windrow's unpaid turn labour is invisible until cure.
- **Exact fix:** add a `windrowNavValueCents` term to `scoring-nav-helpers.ts` (bounded, e.g. `finishedKg × provisional compost c/kg × condition/age factor`) and an accrued-turn-labour liability while `cured === false`; expose both as optional signed NAV audit buckets in `scoring.ts` and `NavBreakdownSchema`, neutral when the seam is absent.
- **Positive regression:** a cured windrow adds a bounded asset value and an uncured one shows an accrued wage liability.
- **Negative regression:** a farm with no windrows scores identically to today (neutral seam).

## CW-06 (Low) — Applying on-farm compost still pays a purchased-amendment cash charge; `apply` skips the owner-hour gate

- **Where:** `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (`:1006`) calls `applySoilAmendment(state, fieldId, 'compost', clock)` with default options; `engine/soil-amendments.ts#applySoilAmendment` (`:277-279`, `:319-354`) charges `max(1, round(acres × catalogPriceCentsPerAcre))` (compost 4,200 c/acre) from `cash` to `fertilizer`. In `tools/registry/manure-storage.ts`, `pile` and `turn` call `manureOwnerHourGate`/`chargeManureOwnerHours`, but `case 'apply'` (`:344-365`) does neither.
- **Why it matters:** the feedstock and turn/cure labour were already paid by the farm, yet land return books a second, purchase-priced amendment charge. The omission of an owner-hour gate on `apply` makes the daily-cap policy inconsistent across the windrow actions. This is an economic-consistency/policy observation, not a core-loop blocker.
- **Exact fix:** either pass a `requireInventory` / zero-cost "on-farm" path to `#applySoilAmendment` for compost produced by `buildCompostPile`, or document the 4,200 c/acre as a spreading/service charge (not a purchase) and rename its ledger memo. Add `apply` to `MANURE_OWNER_HOURS` and the gate/charge if the daily-cap policy is intended to cover spreading.
- **Positive regression:** an on-farm windrow application debits only the documented service cost once and, if gated, consumes the published owner hours.
- **Negative regression:** a purchased compost lot (not from a windrow) is still charged the catalog price; duplicate same-day applications remain idempotent.

---

## Resolved since prior audit (current source re-verified)

These were open in the earlier compost-windrow report or listed in the prompt's post-remediation notes; current source shows them fixed. They are **not** re-reported as open findings.

- **Prior F-04 — hardcoded collection caps in the invariant: RESOLVED.** `engine/state/manure-invariants.ts:7-11` and `engine/state/invariants-extra.ts:71-73` now import `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts` and use them at `manure-invariants.ts:357-363` / `invariants-extra.ts:1398-1401`.
- **Night path live: RESOLVED.** `engine/finance-system.ts:48` imports and `:186` calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` on the night phase.
- **Guardrail helpers live: RESOLVED.** `waste-system.ts#manureStorageSafe` is called by `manureAlerts` (`manure-storage.ts:1200`); `manure-storage.ts#manureReconciliation` is called by the Night fill (`:568`) and status reads (`:221`, observe.ts).
- **Single generation authority with labelled estimators: RESOLVED.** `manage_manure status` publishes `dailyGenerationKg`/`generationEstimator: 'calibrated_per_head'` and `nightFillKg`/`nightFillEstimator: 'herd_pool_delta'` (`manure-storage.ts:219-222`).
- **Facility condition decays: RESOLVED.** `engine/finance/structure-wear-night.ts#structuresWearNight` (called by `finance-system.ts:161`) subtracts `MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5` every 30th day.
- **`mmpCadenceStatus` live: RESOLVED.** `engine/manure-management.ts#mmpCadenceStatus` (`:152-180`) is called by `#manureManagementStatus` (`:269`) as `annualUpdateCadence`, the authority behind `get_mmp_status`.
- **Construction-review notice maps to `file_report`: RESOLVED.** `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`:4513-4515`) maps `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` to `file_report`.
- **Setback/winter gates live and calibrated: RESOLVED.** `applyFinishedCompost` calls `manureSetbackCheck` (`:1013-1071`) and `manureWinterSpreadAssessment` with field-local weather and state-only variance (`:1072-1097`), then applies scaled nutrients to the field (`:1120-1130`).
- **MMP filing invariant relaxed: RESOLVED (as documented).** `assertManureManagementPlanState` validates filing/receipt consistency without requiring a filed plan for a storage-only seam (`manure-invariants.ts:128-320`); the seam is optional.
