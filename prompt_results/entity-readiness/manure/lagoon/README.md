# FarmBench entity audit — manure lagoon (`lagoon`)

Audit of the single manure-storage facility **`lagoon` (Lagoon)** against `prompts/plan-prompt/manure-02-manure-lagoon.md`. Re-derived from current source on **2026-12-29**. No runtime probe was run.

## Verdict (post-implementation, 2027-01-02)

**Fully functional (source-verified); all 14 findings implemented and verified.**

Every finding from the original audit — LAG-01 through LAG-14 — is now
implemented and covered by the regression suite
`tests/unit/entity-readiness/manure-lagoon.test.ts` (16 tests, all pass):

- LAG-01 dispose is refused while a windrow references the facility and
  clears overflow marks on removal.
- LAG-02 an unfiled required initial MMP is noticed and fined once after
  `MMP_INITIAL_FILING_DEADLINE_DAY`.
- LAG-03 a seeded prior-year MMP plan makes the annual fee and its 10 % late
  penalty reachable inside year 0.
- LAG-04 `get_mmp_status.facilities` includes registered storage facilities
  with their contributing AU.
- LAG-05 `apply_manure` requires a fertilize-capable spreader
  (`INSUFFICIENT_CAPACITY` / `buy_machine` when absent) and debits a spread
  cost.
- LAG-06 a duplicate same-day compost application is refused without charging
  or consuming the windrow.
- LAG-07 `apply_manure` draws stored lagoon mass when the herd pool is empty.
- LAG-08 snake_case aliases (`facility_id`, `windrow_id`, `capacity_kg`,
  `feedstock_kg`, `distance_km`) are accepted.
- LAG-09 a worn facility can be repaired through `manage_manure action=repair`.
- LAG-10 `apply_manure` declares its required-argument groups.
- LAG-11 the waste duty is state-derived (`defaultWasteDutyForState`),
  published by `get_waste_status`, charged by `collect_waste`, and a missed
  pickup posts one bounded fine.
- LAG-12 feedlot generation uses the calibrated `beef_feedlot` baseline.
- LAG-13 the construction-review threshold has one authority.
- LAG-14 registration returns `costCents`; status returns `overflowFineCents`
  and `conditionPct`.

**Technical support: fully supported.** **Economic result: not runtime-probed**
— source-derived arithmetic only; the lagoon remains a capital and compliance
cost that only pays back if the manure is exported or its nutrients are
credited. The full per-finding record, files/symbols and evidence are in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-02).

## Verdict (original audit snapshot, 2026-12-29)

**Partially functional** — source-only verdict.

- **Technical support: partially supported.** Identity, registration, nightly fill, overflow fine, haul/export, composting, land return, setback/winter gates, alerting, mass conservation and NAV settlement are source-wired. Material gaps remain:

  - **LAG-01 (High):** `manage_manure action=dispose` leaves dangling `manureOverflowMarks` and `windrows[].facilityId` references; `assertManureStorageState` then rejects the call (`INVARIANT_VIOLATION`), so retiring an empty lagoon is dead after an overflow or whenever a windrow exists.
  - **LAG-02 (High):** a required initial MMP filing has no deadline and no penalty, so a >500 AU lagoon can stay unfiled for the whole season at zero cost.
  - **LAG-03 (Medium):** the annual MMP fee and its late penalty cannot become due inside a single 365-day (year-0) season because `mmpCadenceWindow` starts at `filedAt.yearIndex + 1`.
  - **LAG-04 (Medium):** `get_mmp_status.facilities` omits registered storage facilities even though `animalUnitCapacity` and the 1,000 AU construction-review trigger count them.
  - **LAG-05 (Medium):** land return is a synchronous mutation with no spread work order and no spreader-capacity gate (`laborMachineryAndSpreadingCost: 'not_modeled'`).
  - **LAG-06 (Medium):** a second cured windrow applied to the same field on the same day adds nutrients without the amendment charge.
  - **LAG-07 (Medium):** stored lagoon mass cannot be spread through `apply_manure` once the herd manure pool is empty/sold; only compost or haul reach it.
  - **Low:** schema alias parity, no facility repair path, missing required-argument groups, notice-only missed collection / caller-chosen waste duty, feedlot estimator fallback, and two zero-caller helpers (`CONSTRUCTION_REVIEW_AU_THRESHOLD`, `mmpOverduePenaltyCents`).

- **Economic result: not runtime-probed.** Source-derived arithmetic (below) shows the lagoon is a capital and compliance cost that only pays back if the manure is exported or its nutrients are credited; one seed cannot establish profitability.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `lagoon-audit-2026` (declared for arithmetic; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | standard opening with a 100-head beef cow-calf herd (100 AU, 2,500 kg manure/day), no `extendedSystems.manureStorage` seam; agent registers one 25,000 kg lagoon |
| Horizon | 365 crop days (yearIndex 0, day 1–365) |
| Probe status | not re-probed; source-only |

Source-derived sizing arithmetic (see [stage-01](stage-01-identity-registration.md) and [stage-09](stage-09-profit-invariants-repeatability.md)): `MANURE_STORAGE_AU_PER_KG_CAPACITY = 1/25 = 0.04 AU/kg`, so a 25,000 kg lagoon contributes **1,000 AU** by design capacity alone. That exceeds the 500 AU MMP threshold and lands exactly on the 1,000 AU construction-review threshold (`MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold`) even though the herd is only 100 AU.

## Stage verdicts

| Stage | Result | Evidence |
|---|---|---|
| 1. Identity and registration | Partially functional | [stage-01](stage-01-identity-registration.md) |
| 2. Daily generation and storage | Fully functional (source) | [stage-02](stage-02-daily-generation-storage.md) |
| 3. Hauling, composting, land return | Partially functional | [stage-03](stage-03-hauling-compost-land-return.md) |
| 4. Compliance and deadlines | Partially functional | [stage-04](stage-04-compliance-deadlines.md) |
| 5. Application gates and setbacks | Partially functional | [stage-05](stage-05-application-gates-setbacks.md) |
| 6. Live path versus advisory | Fully functional (source) | [stage-06](stage-06-live-path-advisory.md) |
| 7. Observation and alerts | Partially functional | [stage-07](stage-07-observation-alerts.md) |
| 8. Failure modes and recovery | Partially functional | [stage-08](stage-08-failure-modes-recovery.md) |
| 9. Profit, invariants, repeatability | Not runtime-verified | [stage-09](stage-09-profit-invariants-repeatability.md) |

## Deliverables

- `README.md` — this index
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — anchor, file and doc verification
- [stages.md](stages.md) — stage map
- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-compost-land-return.md](stage-03-hauling-compost-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-advisory.md](stage-06-live-path-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree in this pass.
- `committed-artifact` — present in a committed test/reference file; not executed here.
- `historical` — from an earlier report or dated note; not used to establish current status.
- `runtime-probed` — none claimed in this pass.

## Previous-caveat check

- **M-04 (no field-scout facility read): closed in current source.** `scout_field` publishes per-facility `fillFraction` and `daysToFull` plus `manureStorageEnablingTool: 'manage_manure'` (`src/farmbench/tools/registry/field-work.ts`), `source-verified`. It does not publish kind/capacity/level or the overflow fine, which live on `get_observation.manureReadiness` and `manage_manure action=status`.
- **M-05 (hardcoded storage caps): closed in current source.** `assertManureStorageState` imports `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS` and `MAX_MANURE_HAULS` (`src/farmbench/engine/state/invariants-extra.ts`), `source-verified`.
- **Construction-review notice maps to `file_report`:** confirmed (`CONSTRUCTION_REVIEW_REQUIRED` / `CONSTRUCTION_REVIEW_OVERDUE` in `src/farmbench/engine/observe-alerts.ts`), and `file_report report_type=construction_review` records the pass (`src/farmbench/tools/registry/compliance.ts`), `source-verified`.
- **Night path live from `finance-system.ts`:** confirmed (`advanceManureStorageNight` at `src/farmbench/engine/finance-system.ts:184`), `source-verified`.

## Method

- Read the `lat.md/` authority docs, root `README.md` and `CHANGELOG.md`; then traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night (`createFinanceSystem`) → observation → invariant/NAV.
- Kept scope on `lagoon` and the mass it handles; herd, field and waste-duty machinery inspected only where the lagoon loop directly depends on it.
- No `bun test`, full check chain or live model provider was run.
- `prior/` and `probes/` were left untouched (neither exists in this directory).
