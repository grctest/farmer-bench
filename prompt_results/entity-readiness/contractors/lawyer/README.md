# Lawyer (paid specialist) — entity-readiness audit (re-run 2026-11-28)

**Overall verdict: Partially functional.**

## Results

- **Technical support:** Lawyer identity, 30,000c debit, 6-day Night lag and 0.84/0.03 draw are live; a low draw produces a persisted `blocked` verdict that halts sales at multiple outlets. Remaining gaps are alias/alerts, cancellation receipt and residual outlet coverage.
- **Economic viability:** 30,000c buys a review that can hold a sale until rebooked; season-level value is not proven by a single seed. No fixed-seed dispatcher probe was authorized.

**Persona parameters:** seed `rerun3-law-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with a known counterparty and contract terms, horizon 365 days (yearIndex 0), lawyer engaged for contract topic. No dispatcher probe authorized.

## Evidence policy

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

## Documents

| Document | Contents |
|---|---|
| [README.md](./README.md) | This index, verdict and technical/economic split |
| [stage-01-identity-service-id-and-discovery.md](./stage-01-identity-service-id-and-discovery.md) | Section-3 stage 1: Identity, service ID and discovery |
| [stage-02-what-it-actually-does-versus-what-it-only-records.md](./stage-02-what-it-actually-does-versus-what-it-only-records.md) | Section-3 stage 2: What it actually does versus what it only records |
| [stage-03-best-time-to-engage.md](./stage-03-best-time-to-engage.md) | Section-3 stage 3: Best time to engage |
| [stage-04-worst-time-to-engage-and-lag-window-consequences.md](./stage-04-worst-time-to-engage-and-lag-window-consequences.md) | Section-3 stage 4: Worst time to engage and lag/window consequences |
| [stage-05-booking-lead-time-and-capacity.md](./stage-05-booking-lead-time-and-capacity.md) | Section-3 stage 5: Booking, lead time and capacity |
| [stage-06-pricing-and-reputation.md](./stage-06-pricing-and-reputation.md) | Section-3 stage 6: Pricing and reputation |
| [stage-07-service-quality-and-gates.md](./stage-07-service-quality-and-gates.md) | Section-3 stage 7: Service quality and gates |
| [stage-08-cancellation-penalties-and-failure-modes.md](./stage-08-cancellation-penalties-and-failure-modes.md) | Section-3 stage 8: Cancellation, penalties and failure modes |
| [stage-09-interaction-with-fields-herds-machines-and-staff.md](./stage-09-interaction-with-fields-herds-machines-and-staff.md) | Section-3 stage 9: Interaction with fields, herds, machines and staff |
| [stage-10-settlement-ledger-and-nav.md](./stage-10-settlement-ledger-and-nav.md) | Section-3 stage 10: Settlement, ledger and NAV |
| [stage-11-standing-and-reputation.md](./stage-11-standing-and-reputation.md) | Section-3 stage 11: Standing and reputation |
| [stage-12-profit-and-repeatability.md](./stage-12-profit-and-repeatability.md) | Section-3 stage 12: Profit and repeatability |
| [stage-13-invariants-guard-paths-and-365-day-durability.md](./stage-13-invariants-guard-paths-and-365-day-durability.md) | Section-3 stage 13: Invariants, guard paths and 365-day durability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, exact fixes, positive/negative regressions, now-fixed items |
| [verification.md](./verification.md) | Verification matrix, verdict reconciliation, runtime status |

## Findings summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| S-01 | Medium | OPEN | `request_consultation` is an alias, not a provider-visible schema entry |
| S-03 | Medium | OPEN | Ready lawyer reply emits notice but no advisory alert naming the next tool |
| S-04 | Medium | OPEN | Lawyer cancellation forfeits the fee silently with no receipt |
| LAW-06 | Medium | OPEN | Blocked contract verdict is still omitted by spot and specialty sale outlets |

## Now-fixed (no longer reproducing)

LAW-05 — Contract-review verdict bound to one outlet only — now multi-outlet; S-02 — Booking standing granted at request is now reversed on cancellation

## Scope

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.
