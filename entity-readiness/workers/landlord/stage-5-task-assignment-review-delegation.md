# Stage 5 — Task assignment, review and delegation

Persona question: does the rent-renegotiation tool validate counterparty/current lease/proposed terms before mutating, is `ORG_OWNER_ID` authoritative, does rejection roll back, and are aliases normalized?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Counterparty validated before mutation | `land-auctions.ts:575-584` validates `leaseId`/agreement/termination; `community.ts:733-746` same. Neither requires a `counterpartyId`; the counterparty is implicit. | source-verified | Partial → LAND-01 |
| Current lease + proposed terms validated | `land-auctions.ts:585-614` resolves proposed rent and calls `renegotiateLeaseRent` (`lease-engine.ts:876-949`) | source-verified | Pass |
| Rejected offer rolls back cash/NAV/lease | Both refusal branches return unchanged `leases` and no ledger entries (`land-auctions.ts:626-653`, `community.ts:760-786`) | source-verified | Pass |
| Alias keys normalize | `registry-types.ts:206-269` (`TOOL_ARG_ALIASES`) + `normalizeToolArgKeys` :276-303; handlers use `stringArgAny('leaseId','lease_id')`. `lease_id` is not in the alias table but is read directly by handlers. | source-verified | Pass |
| No caller-supplied rent overrides negotiated value | `create_lease` uses `annualRentCentsPerAcre` at `leases.ts:146-162` yet reports it in `ignoredArgs` at `:222-225`; `renegotiateLeaseRent` accepts above-fair rent unbounded (`lease-engine.ts:926-935`) | source-verified | **Fail → LAND-05** |
| `ORG_OWNER_ID` governs lease binding | `delegation.ts:29` defines it; no lease handler references it | source-verified | **Fail → LAND-12** |

## Full trace

- **Public tool/action + exact schema** — `request_rent_renegotiation` (order 108, domain `leases`, phase `M/A/E`, closed required `['leaseId'|'lease_id']` via `registry.ts:298`), `negotiate_lease` (order 89, `community`), `create_lease` (order 28, required `parcelId`).
- **Registration/availability predicate** — `registry.ts:157,182,186`; no `available`/`prerequisite` predicates; `invokeTool` validates via `tool-validation.ts:39-71` using `validationInputSchema` and normalizes via `dispatcher.ts:1384-1389`.
- **Handler** — `request_rent_renegotiation.invoke` (`land-auctions.ts:573-697`) → `renegotiateLeaseRent` → `withLeaseAnnualRent`; `negotiate_lease.invoke` (`community.ts:731-839`) applies a 0–5% standing discount.
- **Engine mutation** — lease `annualRentCents` and `installments` rewritten (`lease-engine.ts:222-237`), parcel rent mirrored (`land-auctions.ts:663-668`, `community.ts:799-804`), a `RentRenegotiationState` appended, standing adjusted ±1/±2.
- **Scheduler/Night caller** — none for the decision itself (synchronous); expiry sweep in `financial-lifecycle.ts:343-362` (see stage 13).
- **Persisted state + invariants** — `state.leases.agreements`, `state.landAuctions.renegotiations` validated by `invariants-sensing-marketing-water.ts:423-507`.
- **Observation/alert** — responses include `commodityCycleIndex`, `landlordScore`, `reason`, `request`; `get_lease_status` (`leases.ts:1026-1066`) publishes notice/rent days.
- **Ledger/NAV settlement** — no immediate posting; future installments change through `leaseRentNight` (`obligations-night.ts:280-332`).
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Single registrations, closed schemas |
| Reachable | Pass | No hidden state |
| Executed | Pass | Validation before mutation; rollback on refusal |
| Effective | **Fail** | Caller rent honored; binding authority ungated |
| Observable+recoverable | Pass | Specific codes (`RENEGOTIATION_REFUSED`, `UNKNOWN_LEASE`) |
| Settled+durable | Pass | Persisted; no double posting |
| Repeatable+economical | **Partial** | Repeatable, but an over-fair request can ratchet rent upward |

**Stage verdict: Partially functional** — validation/rollback are sound; caller-controlled economics and missing authority gate are not.
