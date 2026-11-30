# Findings and fixes — beef cow-calf

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass, or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## BEEF-C-01 — High

**Finding.** No animal fire or spill consequence exists. `advanceHerdForTick` has no fire/spill consumer; `manureHandlingEconomics` prices removal only, and pen-manure soil spread applies solely on the zoned commit path. A barn/hay fire or feed/water spill cannot damage cow, calf, feed, structure, or liability state, and no priced animal cleanup exists. Source-verified absence.

**Symbols.** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick; src/farmbench/engine/grazing.ts#manureHandlingEconomics`

**Fix.** Add persisted `herd.fireDamage/spillContamination` consumed in `advanceHerdForTick` plus a paid `manage_livestock` cleanup/repair handler posting via `postLedgerEntry` with residual `healthPct/conditionScore` damage.

**Positive regression.** Trigger bounded fire/spill and pay cleanup: assert health/condition loss, posted cost, no full-value restore.

**Negative regression.** Relabel a burned herd clean and sell at prime: assert gate/valuation still reflects persisted damage; clean herd shows no charge.

## BEEF-C-02 — Medium

**Finding.** No dam-to-calf individual exposure edge under default `herd` detail. `advanceAnimalsSeir` runs only from `advanceHerdDetail` for cohort/individual detail via `resolveLivestockDetail`; a sick dam affects her calf only through the aggregate `advanceHerdDisease` hazard. Source-verified partial mechanic.

**Symbols.** `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir; src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`

**Fix.** Add a persisted cow-to-calf exposure term in `advanceHerdForTick` from dam disease plus newborn/colostrum state into `settleMortality`; leave detail-tier SEIR bit-identical.

**Positive regression.** One diseased dam with newborn under herd detail: assert calf hazard rises and quarantine/sale-block alert appears.

**Negative regression.** Healthy dam with current colostrum: assert no calf term and unchanged baseline standard state for a clean herd.

## BEEF-C-03 — Medium

**Finding.** `advanceDisposalCompounding` returns state unchanged unless the ruleset is `realism_v1` or `enableDisposalCompounding` is set, so under default `standard` the compounding fine, outbreak pathogen, and cap have no nightly caller; only flat `chooseDisposalMethod` charges. Source-verified hidden-state limitation (opt-in by design).

**Symbols.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding; src/farmbench/engine/run-config.ts#enableDisposalCompounding`

**Fix.** Enable compounding under `standard` behind the existing cap with a single-writer guard on death movement ids, or disclose the disabled state in `get_herd_status`.

**Positive regression.** With opt-in on, leave a carcass past deadline: assert one capped fine and `chooseDisposalMethod` stops it.

**Negative regression.** Under `standard`, assert repeated Night calls post no fine and no duplicate liability on replay.

## Resolved since prior audit

- **BEEF-01 (High, flat processing price)** — RESOLVED: non-feedlot `send_to_processing` now prices via `cullQuoteForHerd(...).priceCentsPerHead` with the flat cull-cow fallback retired (`src/farmbench/tools/registry/markets.ts#cullQuoteForHerd call-site (~line 1434)`).
- **BEEF-02 (Medium, no dam-to-calf edge)** — STILL OPEN: aggregate-only spread under herd detail confirmed again this wave (`see BEEF-C-02`).
- **BEEF-03 (High, fire/spill gap)** — STILL OPEN: no animal fire/spill consumer found again this wave (`see BEEF-C-01`).
- **BEEF-04 (Medium, disposal opt-in)** — STILL OPEN: gating to realism_v1/opt-in flag confirmed again this wave (`see BEEF-C-03`).
- **BEEF-05 (Low, action-enum drift)** — RESOLVED: `MANAGE_LIVESTOCK_ACTIONS` now advertises `call_vet`, `pregnancy_check`, `assist_birth`, `processor_queue`, `remove_manure`, `clean_incident` (`src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`).

Resolved: 2; still open: 3.

## Verified as current (not findings)

- `survivorsAfterDays` is advisory-only via `cohortSurvivorProjection` (`advisoryOnly: true`); never settles death or sale — `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`.
- `resetColostrumForYear` clears neonatal counters only; adult health/condition/disease untouched — `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`.
- Caller `certificateOnFile/withdrawalCleared/quarantineCleared` flags inert via `IGNORED_MOVEMENT_CLEAR_FLAGS` — `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`.
- `sellLivestock` rejects upgrading `cullClass` and early `monthsLate`; caller values only worsen — `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`.
- One block vocabulary plus one enabling tool per code — `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`.
- `removeHeadAndValue` enforces integer head and zero-value-at-zero-head — `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- `lotConsumptionBlock`/`UNSOUND_LOT_GRADES` block condemned grades at donation sinks — `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
- `runHealthDiagnostic` consumes `vaccineEfficacy`, so a cold-chain break can leave zero effective coverage — `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`.
