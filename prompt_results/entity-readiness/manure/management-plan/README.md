# FarmBench entity audit — manure management plan (MMP)

Audit of the single manure compliance duty **`manure management plan` (MMP compliance, compliance)** against `prompts/plan-prompt/manure-05-manure-management-plan.md`. Re-derived from current source on **2026-12-29**. No runtime probe was run.

## Verdict

**Fully functional (post-remediation)** — all 18 findings implemented and verified by targeted tests; no live-provider or full-season probe was run.

> Original source-only audit (2026-12-29) recorded gaps on the MMP compliance loop; all of them are now closed. The original audit evidence is preserved in [findings-and-fixes.md](findings-and-fixes.md) and the stage documents; the status below records what changed.

- **Technical support: supported.** Every previously reported gap is closed and covered by a targeted regression test (see the implementation status in [findings-and-fixes.md](findings-and-fixes.md) and the commands in [verification.md](verification.md)):

  - **MMP-01 (High):** an applicable farm that never files its initial MMP now gets an `mmp:initial_filing` requirement row, a dated `MMP_INITIAL_FILING_OVERDUE` notice mapped to `file_report`, and one bounded late penalty after `MMP_INITIAL_FILING_DEADLINE_DAY`.
  - **MMP-02 (High):** the opening accepts a seeded prior-year `manureManagementPlan`, `assertManureManagementPlanState` allows `yearIndex -1`, and the year-0 annual-update anniversary and 10 % penalty are reachable and enforced.
  - **MMP-03 (High):** a second cured compost windrow on the same field/day returns `PRECONDITION_FAILED` and leaves the windrow and soil unchanged.
  - **MMP-04 (High):** paid filing fees are no longer re-carried as a five-year NAV liability; only an unpaid retained filing contributes.
  - **Medium:** `manage_manure action=dispose` rejects a referenced facility and clears its overflow mark; `get_mmp_status.facilities` lists registered storage; land application requires a spreader and posts a spreading cost; on-farm compost charges a per-kg spreading cost instead of the commercial per-acre price; stored mass spreads after the herd pool empties; the waste seam is seeded and the first published pickup is enforced at Night; a filing-less plan falls back to state-derived AU and still alerts.
  - **Low:** the audit prompt now cites the correct MMP authority; the `manure` domain is documented and tested as a capability signal; the feedlot estimator uses `beef_feedlot`; registration returns `costCents`; `apply_manure` declares its required-argument groups; worn facilities raise a repair alert; the construction threshold has one authority and the overdue-penalty wrapper has a live caller.

- **Economic result: not runtime-probed.** Source-derived arithmetic (below and in [stage-09](stage-09-profit-invariants-repeatability.md)) shows the MMP is a compliance cost centre (storage capex, 25,000¢ initial fee, 1,500–50,000¢/yr annual fee, 10 % late penalty, overflow fines) whose returns are avoided penalties, nutrients credited to soil / NAV, and small manure-sale revenue. One fixed seed cannot establish profitability.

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

| Stage | Original audit result | Post-remediation status | Document |
|---|---|---|---|
| 1. Identity and registration | Gaps found (now closed) | Fully functional | [stage-01](stage-01-identity-registration.md) |
| 2. Daily generation and storage | Fully functional (source) | Fully functional | [stage-02](stage-02-daily-generation-storage.md) |
| 3. Hauling, composting, land return | Gaps found (now closed) | Fully functional | [stage-03](stage-03-hauling-composting-land-return.md) |
| 4. Compliance and deadlines | Gaps found (now closed) | Fully functional | [stage-04](stage-04-compliance-deadlines.md) |
| 5. Application gates and setbacks | Gaps found (now closed) | Fully functional | [stage-05](stage-05-application-gates-setbacks.md) |
| 6. Live path versus advisory | Fully functional (source) | Fully functional | [stage-06](stage-06-live-path-vs-advisory.md) |
| 7. Observation and alerts | Gaps found (now closed) | Fully functional | [stage-07](stage-07-observation-alerts.md) |
| 8. Failure modes and recovery | Gaps found (now closed) | Fully functional | [stage-08](stage-08-failure-modes-recovery.md) |
| 9. Profit, invariants, repeatability | Not runtime-verified | Implemented and tested; economics not runtime-probed | [stage-09](stage-09-profit-invariants-repeatability.md) |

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
- **MMP-04 NAV liability for paid fees: closed in this remediation pass.** `complianceLiabilityNavValueCents` now carries only unpaid retained filings, so a paid initial/annual fee is not re-charged to NAV for five years.

## Method

- Read `lat.md/environmental-systems.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night (`createFinanceSystem` / `settlementSweepsNight` / `advanceManureStorageNight`) → observation → invariant/NAV for the manure, storage, compliance and waste paths.
- Kept scope on the MMP plus the manure mass it governs; herds, fields, buyers and labour were inspected only where a manure action directly depends on them.
- No `bun test`, full check chain or live model provider was run. `prior/` and `probes/` were left untouched (neither exists in this directory).