# Named-lessor entity readiness audit — `landlord-hansen`

Entity under audit: **`landlord-hansen`** — landlord Hansen (named lessor), landlord; the named lessor of the 40-acre `home_place_40` lease behind `LeaseAgreement.landlordId`. Scope is that one reputation/relationship stakeholder and its land/reputation interaction; neighbours' home lives and unrelated crop/sprayer mechanics are out of scope.

**Persona and evidence basis (recorded once, reused by every stage):**

| Field | Value |
|---|---|
| Seed | `farmerbench-lh-audit-2026-12-18-fixed` (chosen for this audit) |
| Ruleset | `standard` |
| Opening scenario | default home-place farm: `home_place_40`, 40 acres, `starting_lease: true`, catalog $225/ac/yr (adjusted by `STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12`), `landlordId = landlord-hansen` |
| Horizon | 365 crop days / 1,460 ticks / four phases per day |
| Runtime probe | **Not performed.** No dispatcher/tick/LLM probe was run. All conclusions are source-derived or static-schema-derived only. |
| Evidence classes | `source-verified` (current files/symbols), `committed-artifact` (committed catalog JSON), `historical` (prior report), `runtime-probed` (none) |

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The named lessor is a real catalog id, is stamped at opening, is seeded as a persisted counterparty record, its standing moves lease rent/renewal terms and a signed NAV bucket, and rent/notice/renewal settle through Night passes and invariants. But the rent-renegotiation **decision** tool is advertised and provider-visible while its schemas cannot carry the decision argument, so one half of the advertised interaction is dead.
- **Economic result: Not established / defective.** No fixed-seed year was re-run (no probe authorized). Source arithmetic shows a repeatable rent-reduction and standing-accrual exploit (LH-H1) if the decision schema is repaired; generic reference profitability does not establish this entity's profitability.

## Section-3 stakeholder-stage coverage map

The prompt's eight stakeholder walk-throughs are mapped onto the seven required stage documents below.

| # | Section-3 stakeholder stage | Covered in |
|---|---|---|
| 1 | Identity and catalog | [01-exposed.md](01-exposed.md), [06-settled-durable.md](06-settled-durable.md) |
| 2 | Discovery and interaction | [02-reachable.md](02-reachable.md) |
| 3 | Standing and effect | [04-effective.md](04-effective.md) |
| 4 | Spatial and setback interaction | [04-effective.md](04-effective.md) (scope note: spatial flags belong to `neighbour-hansen`, not the lessor) |
| 5 | Reputation consequences | [04-effective.md](04-effective.md), [06-settled-durable.md](06-settled-durable.md) |
| 6 | Observation and alerts | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 7 | Failure modes and recovery | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 8 | Profit, invariants and repeatability | [06-settled-durable.md](06-settled-durable.md), [07-repeatable-economical.md](07-repeatable-economical.md) |

## Document index

| Stage | Document | Result |
|---|---|---|
| 1 — Exposed | [01-exposed.md](01-exposed.md) | **Fail** — `decide_rent_renegotiation` schema omits `requestId`/`decision` (LH-C1) |
| 2 — Reachable | [02-reachable.md](02-reachable.md) | **Partial** — discovery/rent quote/notice reachable; decision arg unexpressible |
| 3 — Executed | [03-executed.md](03-executed.md) | **Partial** — Night rent/notice/renewal wired; decision handler unreachable |
| 4 — Effective | [04-effective.md](04-effective.md) | **Partial** — standing persists and prices rent/NAV; standing-farming path open (LH-H1), first-lease-only read (LH-M1) |
| 5 — Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | **Fail** — advertised enabling tool cannot be called; deadline not in observation (LH-L2) |
| 6 — Settled and durable | [06-settled-durable.md](06-settled-durable.md) | **Pass** — once-keyed cash, invariants, NAV bucket, snapshot reload |
| 7 — Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | **Not verifiable** — no run; source-arithmetic exploit; economics unestablished |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md). Method, evidence classes and resolved-since-prior-audit notes: [verification.md](verification.md).

## Findings at a glance

| ID | Severity | One-line finding |
|---|---|---|
| LH-C1 | **Critical** | `decide_rent_renegotiation` is registered and advertised but its provider and dispatch schemas cannot carry `decision`/`answer` (and provider schema cannot carry `requestId`); the decision half of the loop is dead. |
| LH-H1 | **High** | Tenant both requests and decides a rent renegotiation; acceptance/refusal moves standing once per request, repeatable per tick — source arithmetic shows a rent-cut/standing exploit. |
| LH-M1 | **Medium** | `landlordReputationKey(state)` without a lease id resolves only the first active lease; NAV and generic `get_reputation('landlord')` ignore other lessors. |
| LH-L1 | **Low** | A caller-requested rent is replaced by the engine offer; `proposedRentCents` stores the raw request while decision-time rent is re-priced/clamped without a binding or clamped marker. |
| LH-L2 | **Low** | Pending renegotiation decision deadline is not projected into `buildObservation`/`namedDeadlines`; only `get_land_auctions` shows it, and it names a dead enabling tool. |
