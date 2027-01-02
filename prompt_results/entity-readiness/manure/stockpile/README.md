# FarmBench individual-entity audit — manure stockpile (`stockpile`)

Audit of the single manure/waste entity **`stockpile` (Solid stockpile, `MANURE_STORAGE_KINDS.stockpile`)** against `prompts/plan-prompt/manure-03-manure-stockpile.md`. Re-derived from current `src/` and `lat.md/` on **2026-12-29**. Source-only: no fixed-seed dispatcher probe was executed (no operator authorization was recorded).

## Verdict (post-implementation, 2026-01-02)

**Fully functional (source-verified + targeted dispatcher regression tests).** Every finding
STK-01 through STK-18 from the original audit has been implemented and verified. The storage
seam is wired end to end: registration, nightly fill, overflow fine, haul/export, compost cure,
repair, disposal, setback/winter gates, spreader gate + spread cost, MMP deadlines and fines,
waste duties and notice-to-comply fines, observation, mass conservation and NAV.

- **Technical support: supported.** Verified by
  `tests/unit/entity-readiness/manure-stockpile.test.ts` (21 tests, 71 assertions), plus the
  existing pit/lagoon/storage regressions which pass against the same shared code.
- **Economic result: not runtime-probed on a 365-day seed.** Source-derived pricing stands:
  25,000 kg stockpile registration = 10,000 ¢ (cheapest of the three kinds); export = 2 ¢/kg;
  home compost spreads at `finishedKg × 5 ¢` (not the 4,200 ¢/acre purchased-compost tariff).
  One seed cannot establish profitability.
- **Source-derived AU note:** the shared tree uses the 180-day storage-design conversion
  (`1 / (25 kg/day × 180 days)`), so the 500 AU MMP threshold needs ~2.25M kg of design
  capacity, not 25,000 kg as the original audit arithmetic assumed.

The original audit verdict below is preserved as historical evidence.

### Historical audit verdict (2026-12-29, source-only, preserved)

**Partially functional** — source-only verdict. The storage seam is wired end to end (registration, nightly fill, overflow fine, haul/export, compost cure, setback/winter gates, alerts, mass conservation and NAV), but several gates and deadlines are dead or misleading in the current source. No runtime success is claimed.

- **Technical support: partially supported (source-verified).** The core nightly loop is live and mass-conserving; the gaps below break advertised compliance, recovery and observability paths.
  - **STK-01 (High):** `manage_manure action=dispose` leaves dangling `windrows[].facilityId` and `manureOverflowMarks`; `assertManureStorageState` rejects the call (`INVARIANT_VIOLATION`), so retiring an emptied stockpile is dead after a windrow or overflow.
  - **STK-02 (High):** a required initial MMP filing has no deadline and no penalty; a >500 AU stockpile can stay unfiled for the whole season at zero cost.
  - **STK-03 (High):** the `NOTICE_TO_COMPLY` overdue-fine branch has no live producer in `src/`; only tests inject the notice.
  - **STK-04 (Medium):** the annual MMP fee cadence cannot become due in a year-0 season (`mmpCadenceWindow` starts `filedAt.yearIndex + 1`).
  - **STK-05 (Medium):** `get_mmp_status.facilities` omits registered storage facilities even though their AU drive `animalUnitCapacity` and the 1,000 AU construction-review trigger.
  - **STK-06 (Medium):** land application is a synchronous mutation with no spread work order and no spreader-capacity gate.
  - **STK-07 (Medium):** a second cured windrow applied to the same field on the same day skips the amendment charge and record (`applySoilAmendment` idempotency) while still adding nutrients.
  - **STK-08 (Medium):** stored stockpile mass is not spreadable through `apply_manure` after the herd manure pool is empty or the herd is sold.
  - **STK-09 (Medium):** opening fields carry no `distanceToWaterM`/`distanceToWellM`/`distanceToHouseM`, so the first spread is flagged `setback_unknown`, halved and recorded as a violation, with no `set_field_setbacks` enabling hint.
  - **STK-10 (Medium):** the `manure_storage` freeboard duty (`WASTE_DUTY_REGULATIONS`) is never scheduled or inspected; `advanceWasteNightTick` only samples `spill_cleanup` and `dead_stock`. A missed pickup is notice-only.
  - **STK-11 (Medium):** `applyFinishedCompost` double-credits nitrogen (immediate manure-profile N plus the 18 kg/ha amendment credit) and charges the purchased-compost tariff (4,200 ¢/acre) for home-made compost.
  - **Low:** closed-schema snake_case aliases, condition decay with no repair path, missing `apply_manure` required-argument groups, feedlot estimator fallback, zero-caller helper/duplicate threshold, dropped response fields, and naming/order/code drift.
- **Economic result: not runtime-probed.** Source-derived arithmetic (see [stage-09](stage-09-profit-invariants-repeatability.md)) prices a 25,000 kg stockpile at 10,000 ¢ (cheapest of the three kinds) against a 2 ¢/kg export price and a 4,200 ¢/acre home-compost tariff. One seed cannot establish profitability.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `stockpile-audit-2026-12-29` (declared for arithmetic only; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | standard opening; no `extendedSystems.manureStorage` seam; agent registers one 25,000 kg `stockpile` |
| Horizon | 365 crop days (yearIndex 0, day 1–365), plus a second 365-day season for repeatability checks |
| Probe status | not re-probed; no dispatcher, `bun test` or model provider run |

## Stage verdicts

| Stage | Result | Evidence |
|---|---|---|
| 1. Identity and registration | Partially functional | [stage-01](stage-01-identity-registration.md) |
| 2. Daily generation and storage | Fully functional (source) | [stage-02](stage-02-daily-generation-storage.md) |
| 3. Hauling, composting, land return | Partially functional | [stage-03](stage-03-hauling-composting-land-return.md) |
| 4. Compliance and deadlines | Partially functional | [stage-04](stage-04-compliance-deadlines.md) |
| 5. Application gates and setbacks | Partially functional | [stage-05](stage-05-application-gates-setbacks.md) |
| 6. Live path versus advisory | Fully functional (source) | [stage-06](stage-06-live-path-vs-advisory.md) |
| 7. Observation and alerts | Partially functional | [stage-07](stage-07-observation-alerts.md) |
| 8. Failure modes and recovery | Partially functional | [stage-08](stage-08-failure-modes-recovery.md) |
| 9. Profit, invariants, repeatability | Not runtime-verified | [stage-09](stage-09-profit-invariants-repeatability.md) |

> Post-implementation (2026-01-02): the stage tables above are the preserved 2026-12-29 audit
> evidence. Stages 1, 3, 4, 5, 7 and 8 are now fully implemented and covered by
> `tests/unit/entity-readiness/manure-stockpile.test.ts` (see
> [findings-and-fixes.md](findings-and-fixes.md) "Implementation status"). Stage 9 remains
> "not runtime-probed on a 365-day seed": targeted regression proofs exist, but no full
> season run was executed.

## Report contents

- [stages.md](stages.md) — stage map and gate summary
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regression scenarios
- [verification.md](verification.md) — evidence log and anchor checks
- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Method

- Evidence classes: `source-verified` for every claim in this pass; no `runtime-probed`, `committed-artifact` or `historical` claims are used to establish current status.
- Every cited `src/...ts#symbol` was read in the current tree; every `lat.md/` reference was resolved against the current docs.
- The audit did not modify `src/`, tests, catalogs, configuration or `lat.md/`.

