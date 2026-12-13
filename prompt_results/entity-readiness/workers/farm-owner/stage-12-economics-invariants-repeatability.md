# Stage 12 — Economics, invariants and repeatability

Owner hours are unpriced at exactly 0 in every posting path, hired payroll is separate, and owner/absence state persists across ticks and year boundaries under the org invariant. A fixed-seed season was not run, so repeatability is not claimed.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Unpriced owner | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:479`), `ownerLaborCostCents` (`619-624`), `ownerWorkOutcome` (`627-635`), Night zeroing (`labor-system.ts:709-720`) | source-verified |
| Hired payroll | `settleWorkerPay` (`labor.ts:364-406`), `pay_payroll` (`labor-payroll.ts:19`) | source-verified |
| Off-farm income | `record_ancillary_income` (`finance.ts:2633-2640`) with `ancillaryDominanceGuard` (`ancillary-income.ts`) | source-verified |
| Delegated spend | `MAX_SPEND_AUTHORITY_CENTS = 10_000_000` (`workforce.ts:68`), `withinSpendAuthority` (`75-100`) | source-verified |
| Org invariant | `assertOrgHierarchy` (`delegation.ts:146-181`) via `assertStateInvariants` (`invariants-extra.ts:664`) | source-verified |
| Worker invariants | `assertSensors`, `assertSubscriptions`, herd/field sensing checks (`invariants-sensing-marketing-water.ts:71`; `invariants-community.ts:284`) | source-verified |
| Persistence across year | wellbeing and `workerSeams` are plain persisted state; no year-boundary reset found in the labour pass (`labor-system.ts:1128-1175`) | source-verified |
| Repeatability | a second season is the same code paths; no fixed-seed owner-only vs hired-crew run was executed (source-only rules) | not re-probed |

## Trace

- Public action: full season tool loop.
- Handler/engine: labour system, payroll, delegation.
- Scheduler/Night: `runNightDomainPasses` every Night.
- Persisted state/invariants: `wellbeing`, `labour`, `workerSeams`, `taskAssignments`.
- Observation: NAV and profit readouts (`scoring.ts`, `observe.ts`).
- Ledger/NAV: owner labour contributes no expense and no receivable.
- Evidence: source-verified; runtime repeatability not re-probed.

## Findings

- **OWN-01 (Medium, shared with stage 1):** representation divergence.
- Owner labour is economically free by construction, so accounting profit overstates returns by the
  owner's opportunity cost; the only priced owner time is off-farm/ancillary work with a dominance
  guard. This is a design choice, not a defect, but the economic result of an owner-only season
  remains **not demonstrated** without a run.

## Verdict

**Partially functional** overall for the entity (source-verified technical support; economic result
not demonstrated).
