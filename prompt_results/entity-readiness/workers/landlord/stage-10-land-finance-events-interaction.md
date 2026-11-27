# Stage 10 — Interaction with land, finance and events

Persona question: does a lease bind a real field, do set-asides/availability reflect it, do landlord events mutate persisted state, and do sale gates hold?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Lease binds a real field/parcel | `create_lease` appends leased parcel + field (`leases.ts:190-215`); `lease_pasture` binds existing field or materializes one (`:591-743`) | source-verified | Pass |
| Set-asides reflect lease/conservation | `field.enterpriseUse` from land enterprises (`land-enterprises.ts:213`), `agronomy.ts:605` skips; CRP enrolled acres block planting only via helper (barrel-only) | source-verified | Partial → LAND-07 |
| Landlord events mutate persisted state | Renewal (`lease-engine.ts:1157-1256`), cropped-share settlement (`:986-1154`), negotiation expiry (`financial-lifecycle.ts:210-230`), renegotiation expiry (`:342-363`) | source-verified | Pass |
| Lease reaches sale channel only for crop-share output | `settleDueCropShare` uses `sellSpotLot` (`lease-engine.ts:1077-1096`); `open_negotiation` lease sessions cannot settle (`advanced-systems.ts:502-511`) | source-verified | Pass (with gap → LAND-04) |
| No lease path bypasses grade/price gates | `cropShareLotPriceCents` (`lease-engine.ts:123-139`) uses `settledLotPriceCents` and grade; `sellSpotLot` engine-quoted | source-verified | Pass |
| Negotiation → lease assignment | No handler links an accepted `subjectKind='lease'` session to `createLeaseAgreement`; `source:'negotiated'` is hardcoded | source-verified | **Fail → LAND-04** |

## Full trace

- **Public tool/action + exact schema** — `create_lease`, `lease_pasture`, `settle_crop_share`, `open_negotiation` (`subjectKind:'lease'` allowed at `advanced-systems.ts:306-312`), `make_negotiation_offer`, `get_lease_status`.
- **Registration/availability predicate** — as in stages 1–9.
- **Handler** — lease creation mutates land/fields independently of any negotiation session; renegotiation tools mutate rent directly.
- **Engine mutation** — `createLeaseAgreement`, `withLeaseAnnualRent`, `sellSpotLot`, `applyEffects`.
- **Scheduler/Night caller** — `finance-system.ts:113,122,131,137`.
- **Persisted state + invariants** — land/field/leases seams; no invariant ties a lease to a negotiation session or lessor ID.
- **Observation/alert** — lease deadlines, notices, `get_negotiation_status`.
- **Ledger/NAV settlement** — as in stage 9; no settlement for a `lease` negotiation session.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | All tools live |
| Reachable | Pass | — |
| Executed | Pass | Land mutation real |
| Effective | **Fail** | Negotiation outcome does not bind a lease |
| Observable+recoverable | Pass | — |
| Settled+durable | Pass | — |
| Repeatable+economical | **Partial** | Two parallel paths must be manually reconciled |

**Stage verdict: Partially functional** — land/finance/event effects are real; the negotiation-to-lease seam is missing.
