# Findings and fixes

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

No tests were run. All current findings are **source-verified**; historical items are marked **historical** and were checked against current source.

## Open findings

### F-02 — High — Partial-acre conservation enrollments leave the enrolled acres croppable and harvestable

**Current status:** OPEN (confirmed at current symbol owners; **historical** F2 from the prompt is still open in effect).

**Evidence (source-verified):**
- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` lines 276-292 sets `field.enrolledAcres` but stamps `enterpriseUse: 'conservation_easement'` only when `croppingAcresForLandEnterprise({acres: field.acres, enrolledAcres}) <= 0` — i.e. only when **all** acres are committed.
- `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField` (lines 1245-1252) requires `field.enterpriseUse !== undefined`; the agronomy tick skips only fully committed fields (lines 1332-1337, 2090-2095).
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` line 678 checks only `field.enterpriseUse`; no acreage check on the standard (non-zoned) path.
- `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder` (lines 33-54) implements `ACRES_EXCEED_CROPPABLE` with `enablingTool: 'terminate_land_enterprise'`, but it is reached only through `planPlantFanout` (line 197 `if (input.croppingAcresField !== undefined)`) and `planHarvestFanout` (line 276). The live call sites — `registry-work-order-planting.ts:1946` and `registry-work-order-harvest.ts:700` — never pass `croppingAcresField` (verified by grep: no tool-layer reference to that key). `agronomy.ts#croppingFractionForField` (line 1233) has no caller.
- Net effect: an agent can enroll 10 of 20 acres in a conservation easement, collect 10 acres of annual easement rent, and still plant and harvest all 20 acres. `landEnterpriseStatusView.enrolledAcresByField.croppableAcres` displays the correct number but nothing enforces it.

**Impact:** The advertised conservation restriction is dead for partial enrollments (advertised capability dead + economically exploitable + compliance gap → High). It also breaks the persona's stated rule "does not crop the enrolled acres".

**Exact file/symbol fix:**
1. `src/farmbench/tools/registry-work-order-planting.ts` — in `createPlantingWorkOrder`, after the `enterpriseUse` check (line 688), call `rejectOversizedCroppingOrder(field, requestedAcres, 'plant')` using the resolved planting acres (from work-order input or `field.acres` when unspecified); return its `code`, `detail` and `enablingTool` on failure.
2. `src/farmbench/tools/registry-work-order-harvest.ts` — add the same `rejectOversizedCroppingOrder(field, requestedAcres, 'harvest')` guard before the harvest work order is created.
3. `src/farmbench/tools/registry-work-order-planting.ts:1946` — pass `croppingAcresField: field` into `planPlantFanout`; `src/farmbench/tools/registry-work-order-harvest.ts:700` — pass `field` as the fifth argument of `planHarvestFanout`. This activates the already-written fan-out gate for zoned fields.
4. `src/farmbench/engine/agronomy.ts#createAgronomySystem` — multiply per-field development (GDD/quality accumulation) by `croppingFractionForField(field)` for partially committed fields, so a standing crop on an enrolled-but-not-yet-terminated field cannot accrue the enrolled share; use `cropFullyCommittedForField` only as the full skip.
5. `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` — add a check that any `field.enrolledAcres > 0` belongs to an active restricting enrollment and that `field.enterpriseUse === 'conservation_easement'` iff the field is fully committed, so a persisted seam cannot silently opt out of the gate.

**Proposed positive regression scenario:** On a 20-acre field, enroll 10 acres in `conservation_easement` on day 1; cash increases by 65,000 c; `get_land_enterprise_status` reports `croppableAcres: 10`. `plant_field` for 10 acres succeeds; `harvest_field` for 10 acres succeeds; agronomy advances only the 10 croppable acres.

**Proposed negative regression scenario:** Same setup; `plant_field` and `harvest_field` requesting 20 acres, or a zoned fan-out selecting zones totalling >10 acres, are refused with `ACRES_EXCEED_CROPPABLE`, `croppingAcres: 10`, `enablingTool: 'terminate_land_enterprise'`, and state/cash are unchanged. Omitting the fix, these calls succeed — that is the failing condition.

### F-03 — Low — Orphan land-enterprise helpers: `croppingFractionForField` and `landEnterpriseOpportunityRelevance`

**Current status:** OPEN.

**Evidence (source-verified):**
- `src/farmbench/engine/agronomy.ts#croppingFractionForField` (line 1233) is exported but has no caller in `src/`.
- `src/farmbench/engine/land-enterprises.ts#landEnterpriseOpportunityRelevance` (lines 802-814) is exported but has no caller; `src/farmbench/engine/profit-opportunities.ts:588-589` decides `land_enterprise` availability with `state.fields.length > 0` instead.

**Impact:** Two published readiness/relevance signals are dead; an agent sees a lever as available on a fully enrolled farm and cannot use the richer signal. Localized drift (Low).

**Exact file/symbol fix:** Either wire `landEnterpriseOpportunityRelevance(state)` into `src/farmbench/engine/profit-opportunities.ts#opportunityAvailabilityReport` `case 'land_enterprise'`, using it as the availability/relevance score; and use `croppingFractionForField` in `createAgronomySystem` as in F-02 step 4 — or delete both exports if the advisory layer is intentionally simpler. `lat.md` needs no change if the helpers are deleted; if wired, update the `land-water` and `enterprise-economics` sections to name the live callers.

**Proposed positive regression scenario:** A farm whose only field has `enterpriseUse === 'conservation_easement'` reports `land_enterprise` as unavailable/not-relevant through `get_profit_levers`, and an unenrolled plantable field reports the 30-point relevance.

**Proposed negative regression scenario:** A fully enrolled farm still shows `land_enterprise` as an available lever, or `croppingFractionForField` is referenced only by its own declaration — either is a failure after the chosen fix.

### F-05 — Low — Breach notice maps to a post-hoc enabling tool rather than the duty or status reader

**Current status:** OPEN.

**Evidence (source-verified):** `src/farmbench/engine/observe-alerts.ts:4481` maps `LAND_ENTERPRISE_BREACH → 'enroll_land_enterprise'`. The pre-breach duty alert already carries `honour_land_enterprise_duty` (`land-enterprises.ts#landEnterpriseAlerts` line 690), but after a breach the duty can no longer be acknowledged (`honourLandEnterpriseDuty` returns `ALREADY_RESOLVED`), so the notice's hint points at a new enrollment rather than at reviewing the clawback.

**Impact:** Minor material-agent friction / misleading recovery hint (Low); mirrors `CRP_BREACH → enroll_crp`, so it is a pattern-level drift, not a loop blocker.

**Exact file/symbol fix:** In `src/farmbench/engine/observe-alerts.ts`, change the `LAND_ENTERPRISE_BREACH` entry in the notice-code-to-tool map from `'enroll_land_enterprise'` to `'get_land_enterprise_status'` (the read that discloses the posted clawback and cycle), or add a dedicated `LAND_ENTERPRISE_DUTY_BREACH` code whose hint is `honour_land_enterprise_duty` for the still-active duty case. Keep `landEnterpriseAlerts`' `enablingTool: 'honour_land_enterprise_duty'` unchanged for unbreached duties.

**Proposed positive regression scenario:** After a missed stewardship duty, the `LAND_ENTERPRISE_BREACH` notice names `get_land_enterprise_status`, whose result shows `clawbackPreviews` and the breached duty.

**Proposed negative regression scenario:** A breached notice names `honour_land_enterprise_duty` (which rejects `ALREADY_RESOLVED`) or `enroll_land_enterprise` with no way to review the clawback — either is the failing condition.

## Resolved since prior audit

These items were **historical** leads from the prompt's "Current implementation notes (post-remediation)" and the prior audit it summarizes. They were re-checked against current source and are **not** reported as open. **No runtime probe was run**, so resolution is source-verified, not runtime-probed.

### RES-01 — Critical (resolved): same-year enroll → terminate → re-enroll cash mint

- **Historical claim:** a field can enroll, terminate, and re-enroll in the same year to mint cash each cycle because the duplicate guard only sees active entries and early exit claws back 20%.
- **Current source evidence:** `src/farmbench/engine/land-enterprises.ts` now defines `LandEnterpriseCycle` (lines 140-148) and persists it via `withLandEnterpriseCycles`. `terminateLandEnterprise` appends a cycle keyed to `enrollment.enrolledYearIndex` (lines 395-402, 466-469). `enrollLandEnterprise` refuses a field-year already in `cycles` (lines 218-229: `cycles.some(c => c.fieldId === fieldId && c.yearIndex === clock.yearIndex)` → `PRECONDITION_FAILED`). `assertLandEnterpriseState` (`invariants-extra.ts:1934-1956`) rejects duplicate `fieldId:yearIndex` cycles and `clawedBackCents > paidCents`. Net per field-year: one payment, one 20% clawback at most; a second same-year cycle is impossible.
- **Verdict:** source-resolved. Do not re-report as open.

### RES-02 — Low (resolved/documented): `landEnterpriseNavBucket` allegedly folded into NAV at par and double-counted

- **Historical claim (prompt's F1):** `landEnterpriseNavBucket` is exposed only as `breakdown.landEnterpriseReceivable` and excluded from `assembleNav.total`, while `lat.md/scoring.md` claims it is folded into NAV at par.
- **Current source evidence:** `landEnterpriseNavBucket` has a live caller in `src/farmbench/engine/scoring.ts#collectRawSums` (line 824). `assembleNav` exposes `landEnterpriseReceivable = apply(sums.landEnterprise, 'landEnterprise')` in `breakdown` (line 997) but excludes it from `total` (949-971) and documents that `total`, `navAssetTotalCents` and `navLiabilityTotalCents` exclude it (1004-1007). `lat.md/scoring.md` lines 13 and 41 and `lat.md/validity-evidence.md` line 23 now explicitly state the exclusion because the payment is already cash. `land-enterprises.ts#LAND_ENTERPRISE_NAV_HAIRCUT_KEY` / haircut table label it `par` in both bases as a memo bucket only.
- **Verdict:** no double count; docs and code agree. Resolved/documented, not an open defect.

### Other historical claims checked and refuted

- "Status returns only counts" — refuted by `landEnterpriseStatusView` (full bands, valid kinds, alerts, clawback previews, per-field acres) in stage 01.
- "Duty breach has no live Night caller" — refuted by `events.ts#createEventSystem` line 1234 calling `advanceLandEnterpriseNight` on Night; events system is installed by the dispatcher (`dispatcher.ts:445`).

## Severity summary

| ID | Severity | Status | Title |
|---|---|---|---|
| RES-01 | Critical | Resolved (source) | Same-year re-enrollment cash mint |
| F-02 | High | Open | Partial-acre enrolled acres remain croppable |
| F-03 | Low | Open | Orphan `croppingFractionForField` / `landEnterpriseOpportunityRelevance` |
| F-05 | Low | Open | Breach notice enabling-tool hint |
| RES-02 | Low | Resolved / documented | NAV receivable "folded into NAV at par" claim |

No Medium findings were identified. Technical support is **partial** solely because of F-02; economic viability is **not verified** and source arithmetic plus committed artifacts point to unprofitability for this persona.
