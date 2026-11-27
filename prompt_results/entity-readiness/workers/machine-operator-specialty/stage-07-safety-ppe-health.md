# Stage 7 — Safety, PPE and health

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PASS.**

`PPE_PROFILES` and `LABOUR_FILING_IDS` are real and their effects reach Night injury rolls and cash fines. Heat raises the Night injury hazard from live temperature, and worker health (`injury`) persists across Night passes. The advertised work-order-level PPE check is absent: buying PPE lowers a global hazard multiplier but no work order verifies or consumes equipment, and a missing-filing/heat outcome is a cash/notice consequence only in the Night roll, not a work-order rejection. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `buy_ppe` (`tools/registry/compliance.ts:842`), `file_labour_compliance` (`compliance.ts:811`), `get_labour_compliance_status` (`compliance.ts:869`) | `compliance` | `complianceToolEntries` at `registry.ts:158` | generated fallback with `ppeId`, `quantity`, `filingId`; `buyPPE` validates `ppeId` against `PPE_PROFILES` and integer quantity ≥1 |
| `get_safety_status` (`tools/registry/observe.ts:1156`) | `observe`, read-only | observe group at `registry.ts:114` | publishes certifications, coverage, incident count, notices |
| `manage_workforce` action `certify` (`workforce.ts:149-170`) | `labor` | workforce group | seeded exam grants `equipment_training`/`cdl`/sprayer certs |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `PPE_PROFILES` defines respirator/gloves/goggles/hearing with hazard discounts | `engine/labour-compliance.ts:124-138` | source-verified |
| PPE stock lowers both worker and owner injury rolls | `engine/labor-system.ts:120,145` (`rollInjury` uses `ppeStatus().factor`), `:329-332` (owner); `runner/dispatcher.ts:184` (exposure guard) | source-verified |
| Work-order activation never checks or consumes PPE | `tools/registry-work-order-activation.ts:90-884` (no PPE reference); `engine/scheduler/index.ts:239-307` (no PPE reference) | source-verified |
| `LABOUR_FILING_IDS` covers minimum-wage report and guest-worker plan; late filings/never-filed obligations post fines | `engine/labour-compliance.ts:20-65,201-307,309-406` | source-verified |
| `heatInjuryFactor` raises Night hazard above 32 °C from live weather | `engine/safety-system.ts:69-76`; `engine/labor-system.ts:774-790` | source-verified |
| Worker health (`injury`) persists and recovers across Night passes; injured worker is unavailable | `engine/labor.ts:4-8,191-198`; `engine/labor-system.ts:727-745` | source-verified |
| Safety certs halve hazard rate; `equipment_training` is a seeded exam credential (not a false spray gate) | `engine/safety.ts#certifiedRateMultiplier`; `engine/workforce.ts:641-647` (`CERT_EXAM_IDS`) | source-verified |
| Heat/PPE/filing consequences are observable notices | `engine/labour-compliance.ts:380-391` (`LABOUR_FILING_OVERDUE`, `enablingTool: 'file_labour_compliance'`); `engine/observe-alerts.ts` | source-verified |

## Full trace

1. **Public action:** `buy_ppe(ppeId, quantity)` → `buyPPE`; `file_labour_compliance(filingId)` → `fileLabourFiling`; `manage_workforce(action='certify')` → `attemptCertification`.
2. **Registration/availability:** compliance group non-placeholder; no domain prerequisite (filings apply to any employed hands).
3. **Validation/normalization:** generated schemas validate `ppeId` ∈ `PPE_PROFILES`, safe-integer quantity; filing id ∈ `LABOUR_FILING_IDS`.
4. **Handler:** `buyPPE` posts `equipment`/`cash`, stores `labourCompliance.ppe`; `fileLabourFiling` prices lateness, posts `fines`/`cash`, stores filing.
5. **Engine mutation:** `extendedSystems.labourCompliance.{filings,ppe,obligations}`; `worker.injury` on a rolled injury; `notice[]` for hazards.
6. **Scheduler / Night caller:** `rollInjury` in `createLaborSystem` (`labor-system.ts:696-848`) consumes PPE factor + heat factor; `advanceLabourComplianceNight` (`labor-system.ts:612`) charges follow-ups; `advanceStandingDuties` no-show rolls (`workforce.ts:321`) record incidents.
7. **Persisted state + invariants:** `assertLabourComplianceState` / `assertWorkerSeams` (`invariants-extra.ts:248-272`, `invariants-foundation.ts:390`) bound PPE lines, filings and seam fields; injury `daysRemaining` bounded by Night decrement.
8. **Observation / alert:** `get_labour_compliance_status` reports `ppeHazardFactor`, filing deadlines; `get_safety_status` reports incidents; heat/cold notices published by `observe-alerts.ts`.
9. **Ledger / NAV settlement:** PPE purchase `equipment`/`cash`; filing penalties `fines`/`cash` (`labour-compliance.ts:255-274,315-320`); workers-comp claims priced from settled pay (`labor-system.ts:960-965`); all reflected in cash → `scoreFarmRun`.

## Gaps carried to `findings-and-fixes.md`

- `F-06` — **Medium.** PPE is not checked/consumed at work-order bind or execution; a missing-PPE machine order has no distinct rejection or priced per-order consequence. Add a stamping gate in `activateOperationWorkOrder` and a `PPE_REQUIRED` code (or price PPE factor into `breakdownHazard` per bound operator).
