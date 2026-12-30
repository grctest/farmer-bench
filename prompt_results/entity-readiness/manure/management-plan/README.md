# FarmBench entity audit — manure management plan (MMP)

Audit of the single manure compliance duty **`manure management plan` (MMP compliance, compliance)** against `prompts/plan-prompt/manure-05-manure-management-plan.md`. Re-derived from current source on **2026-12-29**. No runtime probe was run.

## Verdict

**Partially functional** — source-only verdict.

- **Technical support: partially supported.** Identity, fee quoting, the fee-collection handler, daily generation, nightly storage fill/overflow, haul/export, composting, land return, setbacks/winter gates, observation and mass/NAV settlement are source-wired. Material gaps remain on the entity's own compliance loop:

  - **MMP-01 (High):** a required initial MMP filing has no deadline and no penalty; an unfiled >500 AU operation pays nothing for the whole season.
  - **MMP-02 (High):** the annual-update deadline and 10 % late penalty cannot become due inside a 365-day year-0 season (`mmpCadenceWindow` starts at `filedAt.yearIndex + 1`).
  - **MMP-03 (High):** a second cured compost windrow applied to the same field on the same day bypasses the compost amendment charge while still adding nutrients.
  - **MMP-04 (High, prior caveat still open):** NAV adds already-paid MMP filing fees back as a liability for the 5-year `MMP_RECORD_RETENTION_YEARS` window.
  - **Medium:** `manage_manure action=dispose` invariant failure (dangling overflow marks / windrow references); `get_mmp_status.facilities` omits registered storage facilities; land application has no spread work order or spreader-capacity gate; on-farm compost is charged the commercial per-acre compost price; stored mass cannot be spread once the herd pool empties; the waste Night sweep is a no-op without a pre-existing `waste` seam; a plan with no filing record silently zeroes its penalty.
  - **Low:** prompt premise drift (MMP is not in `MANURE_STORAGE_KINDS` / `WASTE_DUTY_REGULATIONS` / `MANURE_PROFILE_BANDS`), inert `manure` active domain, feedlot estimator fallback, registration receipt omission, missing required-argument groups, facility condition decay with no repair path, and two zero-caller duplicate helpers.

- **Economic result: not runtime-probed.** Source-derived arithmetic (below and in [stage-09](stage-09-profit-invariants-repeatability.md)) shows the MMP is a compliance cost centre (storage capex, 25,000¢ initial fee, 1,500–50,000¢/yr annual fee, 10 % late penalty, overflow fines) whose only returns are (a) avoided penalties, (b) nutrients credited to soil / NAV, and (c) small manure-sale revenue. One fixed seed cannot establish entity profitability; neither technical support nor a single-seed arithmetic exercise does.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `mmp-audit-2026` (declared for arithmetic; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening (`CANONICAL_OPENING_ID`); 60 layers (0.6 AU), catalog facility `facility_swine_finisher_small` (400 AU) + `facility_apiary_yard` (0 AU), cash 10,000,000¢, one 40-acre field, no `extendedSystems.manureStorage` / `waste` / `manureManagementPlan` seam |
| Horizon | 365 crop days (`yearIndex` 0, days 1–365) |
| Probe status | not re-probed; source-only |

Source-derived sizing arithmetic: opening `effectiveAnimalUnits` is **400 AU** (`safo_exempt`). `MANURE_STORAGE_AU_PER_KG_CAPACITY = 1 / 25 = 0.04 AU/kg`, so an agent registers ≥ 2,501 kg of storage (10,004¢ pit at 1.2¢/kg for 3,000 kg = 3,600¢) to cross `MMP_ANIMAL_UNIT_THRESHOLD` (strictly `> 500`) and become `mmp_required`. At 520 AU the annual fee is 7,800¢ and the 10 % late penalty is 780¢; 1,000 AU adds the 25,000¢ construction-permit fee and the 25,000¢ one-time overdue review penalty.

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

## Deliverables

- `README.md` — this index
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — anchor, file and doc verification
- [stages.md](stages.md) — stage map
- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree in this pass.
- `committed-artifact` — present in a committed file; not executed here.
- `historical` — from an earlier report or dated note; not used to establish current status.
- `runtime-probed` — none claimed in this pass.

## Previous-caveat check

- **M-01 construction-review codes map to `file_report`: closed in current source.** `CONSTRUCTION_REVIEW_REQUIRED` / `CONSTRUCTION_REVIEW_OVERDUE` map to `file_report` in `src/farmbench/engine/observe-alerts.ts`; `file_report report_type=construction_review` calls `recordConstructionReview` in `src/farmbench/tools/registry/compliance.ts`.
- **M-02 filing invariant checks `Array.isArray` only: closed in current source.** `assertManureManagementPlanState` (`src/farmbench/engine/state/manure-invariants.ts:128`) checks `Array.isArray(filings)`.
- **M-03 facility condition decays and NAV prices condition: closed in current source.** `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts`) applies `MANURE_FACILITY_MONTHLY_WEAR_PCT`; `manureFacilityNavValueCents` (`src/farmbench/engine/scoring-nav-helpers.ts:54`) prices `cost × conditionPct / 100`.
- **M-05 hardcoded 12/12/24 caps: closed in current source.** `assertManureStorageState` (`src/farmbench/engine/state/invariants-extra.ts`) imports `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts`.
- **M-06 stale table premise: still a prompt premise, not code.** `MANURE_STORAGE_KINDS` is pit/lagoon/stockpile, `WASTE_DUTY_REGULATIONS` is the eleven waste duties, `MANURE_PROFILE_BANDS` is the four nutrient profiles; the MMP is `manure-management.ts`. Recorded as MMP-12.
- **MMP-04 NAV liability for paid fees: still open in current source.** Recorded as MMP-04; `MMP_RECORD_RETENTION_YEARS` is now shared by handler and invariant.

## Method

- Read `lat.md/environmental-systems.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night (`createFinanceSystem` / `settlementSweepsNight` / `advanceManureStorageNight`) → observation → invariant/NAV for the manure, storage, compliance and waste paths.
- Kept scope on the MMP plus the manure mass it governs; herds, fields, buyers and labour were inspected only where a manure action directly depends on them.
- No `bun test`, full check chain or live model provider was run. `prior/` and `probes/` were left untouched (neither exists in this directory).