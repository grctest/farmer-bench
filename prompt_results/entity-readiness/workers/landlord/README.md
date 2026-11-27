# Landlord stakeholder audit — index

Standalone FarmBench individual-entity audit of the **Landlord** as a working counterparty. No web/network, no `bun test`, no full check chain, no live provider, and no dispatcher probes were authorized. All findings are **source-verified** against the current `src/` tree; committed artifacts and prior audits are used only to preserve identifiers or to mark historical context. Runtime behavior is explicitly **not re-probed**.

## Persona and evidence frame

| Item | Value |
|---|---|
| Seed | 3 (fixed; published reference calls this a profitable seed) |
| Ruleset | `standard` (leaderboard default; no realism gates on leases) |
| Opening scenario | Canonical standard opening: exactly one catalog starting lease, `home_place_40`, 40 ac, `annual_rent_cents_per_acre = 22500` (`src/farmbench/engine/scenario.ts#306-341`, `src/farmbench/catalog/data/parcels.json`) |
| Horizon | 365 crop days / 4 phases per day / 1460 ticks (`src/farmbench/engine/clock.ts#PHASES`, `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`) |
| Evidence classes | **source-verified**, **committed-artifact**, **runtime-probed**, **historical** |
| Runtime status | **not re-probed** (no dispatcher/live-provider authorization) |

A source-only audit can establish a defect, a dead helper or a structural impossibility. It cannot claim that a dispatcher path succeeds at runtime. No such claim is made below.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** — lease creation/rent settlement/flex & crop-share Night settlement are wired, but the landlord negotiation profile, the reputation key, the renewal standing key and the lease record are not connected into one loop; named-lessor reachability is absent. |
| **Economic viability** | **Not verifiable** from source only for the fixed seed (no runtime probe). Source-level arithmetic shows rent posts once through the ledger, but landlord standing has no NAV path and caller rent is honored. |

Seven gates used throughout: **Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical**.

## Documents

| File | Content |
|---|---|
| [stage-1-identity-role-reachability.md](stage-1-identity-role-reachability.md) | Reputation key, missing named landlord ID, `counterpartyKind`, provider visibility |
| [stage-2-best-worst-relations-lease-assignment.md](stage-2-best-worst-relations-lease-assignment.md) | Standing → willingness/terms, negotiation exposure, profile selection |
| [stage-3-standing-gating-credential-reputation.md](stage-3-standing-gating-credential-reputation.md) | `get_reputation`, bounds, persistence, NAV reach |
| [stage-4-negotiation-profile-round-scheduling.md](stage-4-negotiation-profile-round-scheduling.md) | 5 rounds, concession schedule, relationship weight, reservation spread, 14-day expiry |
| [stage-5-task-assignment-review-delegation.md](stage-5-task-assignment-review-delegation.md) | Rent-renegotiation validation, `ORG_OWNER_ID`, rollback, alias normalization |
| [stage-6-rent-settlement-standing-nav.md](stage-6-rent-settlement-standing-nav.md) | Ledger settlement, cash/receivables, NAV, double-pay guards |
| [stage-7-conservation-clawbacks.md](stage-7-conservation-clawbacks.md) | Lease conservation restrictions, notice/renewal dates, clawbacks |
| [stage-8-performance-coaching-autonomy.md](stage-8-performance-coaching-autonomy.md) | Observability of standing/rounds/expiry, autonomy, neglected relationship |
| [stage-9-lease-forms.md](stage-9-lease-forms.md) | fixed / flex / crop-share / grazing form distinctness and settlement |
| [stage-10-land-finance-events-interaction.md](stage-10-land-finance-events-interaction.md) | Field binding, set-asides, landlord events, sale gates |
| [stage-11-failure-modes.md](stage-11-failure-modes.md) | Named failure paths and safe failures |
| [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) | Ledger/scoring/invariant reconciliation, second cycle |
| [stage-13-deadline-observability-recovery.md](stage-13-deadline-observability-recovery.md) | Deadline publication, rejection codes, offer reopening, rent-call recovery |
| [stage-14-year-boundary-lease-continuity.md](stage-14-year-boundary-lease-continuity.md) | Cross-year persistence, invariant gaps, standing baseline |
| [findings-and-fixes.md](findings-and-fixes.md) | C/H/M/L ranked findings, exact fix symbols, positive/negative regression scenarios |
| [verification.md](verification.md) | What was read, what was actually verified, and what was not re-probed |

## Finding count summary

Critical **0** · High **5** · Medium **6** · Low **3** = **14** total. See `findings-and-fixes.md`.
