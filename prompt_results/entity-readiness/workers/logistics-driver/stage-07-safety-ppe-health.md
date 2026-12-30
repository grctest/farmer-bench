# Stage 7 — Safety, PPE and health

## Scope

`rollInjury` can injure the driver and `workerAvailable` gates out injured
drivers; the 25-short-ton payload, 15,000 lb frost axle limit (Feb–Apr) and
80,000 lb GVW are enforced in the load path as safety/compliance gates, not
merely displayed; a violation rejects the haul with a specific code rather than
crashing or minting freight revenue.

## Trace

- `labor-system.ts#rollInjury` — rolls ergonomic strain (hours ≥ 6) and safety
  injury (hours ≥ 8) using fatigue, PPE factor, certifications and heat; sets
  `worker.injury` with `daysRemaining`.
- `workerAvailable` returns false when `worker.injury` or `worker.illness` is
  set; the scheduler pauses `operator_exhausted` and blocks new binding.
- Health: `rollWorkerIllness` at Night; `workerAvailable` gates illness.
- Weight gates: `haulLoadGate` (payload from `payload_tons ?? 25`, GVW 80,000,
  frost axle 15,000 for months 2–4), `haulComplianceVerdict`, activation frost
  axle.
- PPE: activation `PPE_REQUIRED` when `ppeHazardFactor(state) >= 1`; `buy_ppe`
  is the enabling tool.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Injury can occur | `rollInjury` | source-verified | Pass |
| Injured driver gated out | `workerAvailable` | source-verified | Pass |
| Payload 25 t enforced | `haulLoadGate`, `haulComplianceVerdict` | source-verified | Pass (weight basis gap LOG-01) |
| Frost axle 15,000 lb Feb–Apr | `axleLimitLb`, activation, scheduler | source-verified | Pass (weight basis gap LOG-01) |
| GVW 80,000 lb | payload-only compare | source-verified | **Never binds — LOG-04** |
| Violation rejects, no crash | returns code + data | source-verified | Pass |
| No freight on rejection | `haul_load` returns pre-ledger state | source-verified | Pass |
| PPE gate before binding | activation | source-verified | Pass |

## Notes

- `rollInjury` and `runNightDomainPasses` are module-private in
  `labor-system.ts` (LOG-11); both have live callers from `createLaborSystem`.

**Stage verdict: Partially functional (weight-gate parameter defects LOG-01/04).**
