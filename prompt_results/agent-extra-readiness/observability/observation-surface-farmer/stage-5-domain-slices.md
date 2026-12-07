# Stage 5: Domain slices

Do all active domains have an observation slice, or do some never appear?

## Evidence matrix

| Domain | Observation slice | Evidence | Class |
| --- | --- | --- | --- |
| farm | always in `domains` | `active-domains.ts:12` | source-verified |
| livestock | `herds`, `readiness.herdCare`, `parlourCrew` | `active-domains.ts:13-15`; `observe.ts:3312,3468` | source-verified |
| apiary/bees | `apiary` (only when colonies exist) | `active-domains.ts:16-18`; `observe.ts:3327-3359` | source-verified |
| machinery | `infrastructure`, `fuel` | `active-domains.ts:19-21`; `observe.ts:3465` | source-verified |
| storage | `storage` (explicit `active:false` when absent) | `active-domains.ts:22-24`; `observe.ts:3259` | source-verified |
| manure | `manureReadiness` conditional | `active-domains.ts:25-30`; `observe.ts:3244` | source-verified |
| aquaculture | `ponds` conditional | `active-domains.ts:31-33`; `observe.ts:3360-3369` | source-verified |

## Stage trace

- Tool/schema: `domains` (`observe.ts:1952`) and `capabilities` (`1954`).
- Handler: `activeDomains(state)` and `domainCapabilityMap(state)` at `observe.ts:3240-3241`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `assertDomainCapabilities` guards enabled-without-state (`active-domains.ts:110-118`).
- Observation/alert: conditional enterprise slices accompany their domain.
- Ledger/NAV: n/a.

**Stage verdict: fully functional.** Every active domain has a slice or an explicit capability note; absence is distinguishable from misconfiguration through `capabilities`.
