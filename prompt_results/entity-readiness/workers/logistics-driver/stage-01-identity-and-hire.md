# Stage 1 — Identity, role string and how the agent hires it

## Scope

Verify the role string is exactly `logistics`, that `hireWorker` /
`hireMarketCandidate` create a `WorkerState` with the `logistics` wage band of
1700–3000 ¢/hr, that `workerAvailable` sees the new driver, that the band is
distinct, that wage validation blocks out-of-band rates, and that the hire is a
worker not a CONTRACTOR haul entry.

## Trace

- Tool: `hire_worker` (`src/farmbench/tools/registry/labor.ts`, order 47,
  domain `labor`, phase `M/A/E`, `available: externalLaborAllowed`).
- Handler validates role against `['operator','field','livestock','logistics','foreman']`;
  maps `ROLE_WAGE_BAND.logistics = 'logistics'`; looks up the catalog band
  (`catalog/data/labour/labour.json`: 1700–3000); rejects out-of-band wage
  (`WAGE_OUT_OF_BAND`); rejects declared certifications (`VALIDATION_ERROR`,
  enabling tool `manage_workforce`); ignores caller `cdlExemptMiles`.
- Constructs `WorkerState` (`labor.ts`) with `role`, `skill`, `hourlyWageCents`,
  `shiftHours`, `fatigue: 0`, `payAccruedCents: 0`, `employed: true`,
  `certifications: []`, `hiredDay/YearIndex`, `morale: 75`.
- Appends via `hireWorker` (`labour-management.ts`), writes the worker seam via
  `upsertWorkerSeam` (reliability, noShowProb, comp flag, escalation contact),
  posts the hiring cost ledger entry (`labor` debit, `cash` credit), decrements
  cash.
- `workerAvailable(worker, hours)` (`labor.ts`) returns true for the new driver
  (employed, uninjured, not ill, no time off, fatigue < 90, within 1.5× shift).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Role string `logistics` | `registry/labor.ts` validRoles | source-verified | Pass |
| Band mapping logistics → logistics | `labour-management.ts#ROLE_WAGE_BAND` | source-verified | Pass |
| Band 1700–3000 | `catalog/data/labour/labour.json` | source-verified | Pass |
| Distinct from other bands | labour.json (machinery 1800–3200, field 1500–2600, livestock 1600–2800) | source-verified | Pass |
| Out-of-band rejected | `WAGE_OUT_OF_BAND` in `hire_worker` | source-verified | Pass |
| Market candidate seeded | `hireMarketCandidate`, `hireMarketPoolSize` | source-verified | Pass |
| `workerAvailable` sees new driver | `labor.ts#workerAvailable` | source-verified | Pass |
| Not CONTRACTOR | no `operatorId: 'CONTRACTOR'` path in hire; CONTRACTOR is `hire-contractor.ts` | source-verified | Pass |
| Regression coverage | `tests/unit/entity-readiness/workers-logistics-driver.test.ts` LOG-003/010 | committed-artifact | Pass |

## Findings

None new. (Wage-band items were resolved in the prior pass and are not re-reported.)

**Stage verdict: Fully functional (source-verified).**
