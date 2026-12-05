# 83 / Stage 3 — Follow-ups (Night)

Engine: `advanceLabourComplianceNight` (`engine/labour-compliance.ts:355-463`).
Live caller: `runNightDomainPasses` (`engine/labor-system.ts:818-856`, call at
`:853`), reached on Night for both owner-only (`:932`) and hired-crew (`:1425`)
farms. Companion Night leg: `payrollPenaltyNight`
(`engine/finance/payroll-night.ts:19-160`) inside `createFinanceSystem`
(`engine/finance-system.ts:177`). Canonical system order threads labour
before finance (`engine/systems.ts:193-205`).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Late-filed follow-up, once/year | Records with `filedDay>dueDay` charge `labourFollowUpPenaltyCents - record.penaltyCents` (floor 0) and stamp `penalizedYears` (`labour-compliance.ts:366-390`) | source-verified | Partial — **F2** |
| Unfiled obligation, once/year | Past-due unfiled requirements charge `compliancePenaltyCents(daysLate)`, push marker `labour_filing_unfiled:<year>:<id>` to `programsState.applications` **and** an `obligations` record, notice `LABOUR_FILING_OVERDUE` (`:391-441`) | source-verified | Pass when seam exists |
| Gate on seam existence | `if (compliance === undefined) return state` (`:356-357`) — a farm that has never filed/bought/status-created the seam gets **no** advance-leg charge and no obligation record | source-verified | **Fail — F1** |
| Payroll-leg unfiled charge | `payrollPenaltyNight` charges `labourFollowUpPenaltyCents` (2 days) + same marker + `LABOUR_FILING_UNFILED` notice, but writes **no obligation record** and does not check `obligations` (`payroll-night.ts:33-87`) | source-verified | **Fail — F1** |

## F1 — dual unfiled-charge authority (High, revised from prompt lead)

Both legs now use the identical marker, and in canonical labour→finance
threading the marker prevents a literal double post *within one tick*.
The defect that survives:

1. **Undefined-seam farms:** advance leg no-ops; payroll leg charges the
   2-day follow-up and the marker, forever (advance keeps no-opping until
   the seam is created by a filing/PPE purchase).
2. **Later filing over cap:** `fileLabourFiling` credits only `obligations`
   (`priorChargedCents`, Stage 2) — the payroll follow-up charge is invisible,
   so e.g. minimum-wage filed on day 90 after a day-61 payroll charge posts
   3,000 (payroll) + 45,000 (filing, prior=0) = **48,000 > 45,000 cap**,
   while the filing result discloses `annualLiabilityCents = 45,000`.
3. **Order dependence:** finance-first (standalone Night harness per
   `finance-system.ts` composer) charges only the 2-day follow-up and the
   marker then *blocks* the advance leg's full late penalty — the amount
   depends on which system runs first, not on the published requirement.

## F2 — follow-up remainder mis-subtraction (Medium)

Advance charges `followUp - record.penaltyCents` where `record.penaltyCents`
excludes the prior obligation charge. Example (source-derived): obligation
charged 1,500 on day 61; file day 62 → filing penalty 1,500; Night follow-up
= 3,000−1,500 = 1,500; total cash 4,500 vs disclosed annual liability
min(cap, 1500+1500+3000)=6,000. The remainder should subtract
`priorCharged + penaltyCents`.

## Stage verdict: Partial

Bounded once-per-year follow-ups exist and are deduped per path, but the two
paths share only the marker, not the obligation ledger — amounts are
order- and seam-dependent.
