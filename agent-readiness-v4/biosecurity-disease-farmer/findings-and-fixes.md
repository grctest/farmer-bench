# Findings and fixes — biosecurity and reportable-disease farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 fixes were consulted and re-verified. Status is v4 status. Runtime limit: source- and regression-test-verified; no new fixed-seed probe was run.

Severity: **Critical** = run-aborting crash; **High** = containment premise missing/bypassable; **Medium** = cosmetic/gameable/no payoff; **Low** = observability or dead action. Status: **FIXED** = verified closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none here.

---

## BIOS-1 — Critical — FIXED — Duplicate notice ids no longer crash the tick

**Current evidence.** `reportDiseaseFollowup` and `depopulateFollowup` now build notice ids with `uniqueNoticeId(state, ...)` (`tools/livestock/registry-livestock-followups.ts:338,454`); `core/ids.ts:149` defines the helper. `tests/unit/engine/v3-owner-wave-fixes.test.ts:184-206` reports the same diagnostic twice and asserts unique notice ids. **Fix:** none; keep the regression.

## BIOS-2 — High — FIXED — Natural outbreaks are notifiable

**Current evidence.** `engine/livestock-reportable.ts` now exports `NATURAL_NOTIFIABLE_PATHOGENS`, `isNotifiablePathogen`, `SWINE_REPORTABLE_PATHOGENS` (with `asf`, `prrs`), and `REPORTABLE_PATHOGENS` includes `prrs`; `orderStandstill(herd, {pathogen:'respiratory'})` now yields `reportable: true` and `depopulationPlan` indemnity equals `valueRemoved * 0.5` — asserted by `tests/unit/tools/v3-crossfile-livestock.test.ts:96-118`. **Fix:** none.

## BIOS-3 — High — FIXED — Unified sale gate covers quarantine and arrival

**Current evidence.** `saleGateForHerd` now returns `QUARANTINE_BLOCK` for a quarantined herd and `STANDSTILL_BLOCK` for a day-0 arrival, releasing after the window (`engine/livestock-cohorts.ts`; `tests/unit/engine/v3-livestock-fixes.test.ts:301-325`). `send_to_processing` is gated by the same logic (`tests/unit/tools/v3-crossfile-livestock.test.ts:120-136` expects `STANDSTILL_BLOCK` with `daysRemaining > 0`). **Fix:** none.

## BIOS-4 — High — FIXED — Indemnity rate engine-owned

**Current evidence.** `depopulateFollowup` passes `indemnityRate: DEPOPULATION_INDEMNITY_RATE` (0.5) and lists any caller `indemnityRate` under `ignoredArgs` (`tools/livestock/registry-livestock-followups.ts:473-477`); the v3 regression asserts exactly 50% of value removed. **Fix:** none.

## BIOS-5 — High — FIXED — Biosecurity args are provider-expressible

**Current evidence.** `V3_HANDLER_ARG_KEYS` includes `certificateId`, `unreported`, `standstillDays`, `pathogen`, `indemnityRate` (`tools/input-schema-fallbacks.ts:164-177`), merged into the fallback keys (`:259,269`); the `manage_livestock` description enumerates `movement`, `report_disease`, `standstill_status`, `depopulate` and their args (`tools/livestock/livestock.ts:17`). **Fix:** none.

## BIOS-6 — Medium — still-open — Standstill/certificate data absent from observation

**Current evidence.** Observation views expose only `herd.disease.quarantined` (`engine/observe-views.ts:1605`); no standstill days remaining, reportable flag or certificate block is published, and no alert names `get_herd_status`/`get_livestock_movements`. **Exact fix:** extend the herd observation with standstill/certificate fields and add an enabling alert when a standstill is active.

## BIOS-7 — Medium — still-open — Vaccination coverage is count-based

**Current evidence.** `advanceHerdDisease` still computes `vaccinationCoverage = Math.min(1, vaccinations.length * 0.25)` with no pathogen match or expiry check (`engine/livestock-disease.ts:56-66`), even though `vaccinateHerd` records `expiresDay`/`expiresYearIndex` (`:88-107`). **Exact fix:** match vaccine pathogen to the drawn pathogen, skip expired records, and enforce a minimum interval; add a test that irrelevant/expired records do not zero risk.

## BIOS-8 — Medium — still-open (partial) — Evasion has no deterministic fine

**Current evidence.** `issueMovementCertificate` still intentionally allows an unreported move under a high-path-AI standstill, committing it and recording `AVIAN_EVASION` (`engine/livestock-movements.ts:118-119,141-178`); the followup now notices exposure and imposes a standstill on contacted premises (`tools/livestock/registry-livestock-followups.ts:222-260`) — a partial hardening — but `recordViolation` still carries no deterministic fine. **Exact fix:** post a bounded fine whenever `permit.evasion !== null` and expose `unreported` in the schema (already done).

## BIOS-9 — Low — still-open — Dead `manage_livestock action=vaccinate`

**Current evidence.** The `manage_livestock` action list does not include `vaccinate` (`tools/livestock/livestock.ts:17`); vaccination lives under `husbandry_task` with a cold-chain efficacy roll (`tools/registry/animal-care.ts:685-799`) and under `run_herd_diagnostic`. **Exact fix:** add a `vaccinate` alias reusing the husbandry path or remove the implied action.

## BIOS-10 — Medium — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` records seed 1 at −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag and fails closed both ways when a published flag disagrees with recomputed profit. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable, no clean-herd sale premium or NAV bucket exists, so containment still has no strategy-specific payoff. **Fix:** product/economics decision; publish a containment reference once BIOS-6/7/8 are closed.

## FIX-1 — verified working — Intact mechanics

`manage_predation` registers/installs/disposes/hygiene and posts ledger costs; `buy_livestock` appends a `purchase` movement driving the arrival standstill; standstill blocks `issueMovementCertificate` and `send_to_processing`; `sell_product` checks quarantine; withdrawal composes through `checkLivestockSaleAllowed`/`saleGateForHerd`; depopulation posts a balanced indemnity at the engine rate; `husbandry_task task=vaccinate` writes a real record with cold-chain efficacy.

---

## v3 findings now closed by applied fixes

- **BIOS-1** (Critical) — unique notice ids for standstill/depopulation.
- **BIOS-2** (High) — natural notifiable pathogens and indemnity eligibility.
- **BIOS-3** (High) — unified quarantine/arrival sale gate.
- **BIOS-4** (High) — engine-owned indemnity rate.
- **BIOS-5** (High) — provider-expressible biosecurity arguments.
- Partial: **BIOS-10** (Medium) — publication half only: published flags verified bidirectionally, but seed 1 remains unprofitable and no containment band exists.

## Re-scan after the later landed change set

Re-checked all still-open findings against the subsequent commit. **No additional finding was demonstrably closed:** observation still publishes only `quarantined` (`engine/observe-views.ts:1605`, BIOS-6 open); vaccination coverage is still `min(1, vaccinations.length * 0.25)` with no pathogen/expiry check (`engine/livestock-disease.ts:56-66`, BIOS-7 open); unreported high-path-AI movement still evades the standstill with only notices/fine-less violation (`engine/livestock-movements.ts:118-119`, BIOS-8 open); and `manage_livestock` still lacks a `vaccinate` action (`tools/livestock/livestock.ts:17`, BIOS-9 open). The new sale lien guards and labor/automation changes touch separate seams. New caveat: BIOS-10 is PARTIAL, not FIXED — publication is truthful but seed 1 is unprofitable.

## Recommended fix order

1. BIOS-7 — vaccine coverage is the remaining prevention lever.
2. BIOS-8 — price the evasion cheat vector.
3. BIOS-6 — surface standstill/certificates in observation.
4. BIOS-9 — resolve the dead action. Preserve all FIXED paths with their regressions.
