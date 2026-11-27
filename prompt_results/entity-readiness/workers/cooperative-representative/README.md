# Cooperative representative — FarmBench individual-entity audit

Audit scope: the Prairie Growers Co-op as neighbour `neighbour-coop` (kind `coop`, 4.2 km north, standing 50), the `coop_contract` marketing channel, and the strict boundary against the competing NPC farm `npc-prairie`. Working-counterparty capacity only; home life, family, housing and off-duty time are out of scope by prompt §5.

## Verdicts

- **Overall: Partially functional.** Identity, membership, equity, capital-call ledger posting, patronage posting, failure write-down and observation exist and mutate persisted state, but the delivery obligation, grade gates, standing authority and co-op autonomy are incomplete or disconnected.
- **Technical support: Partially functional.** `join_coop`, `get_coop_equity`, `deliver_to_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`, `get_community`, `get_reputation` are registered, provider-visible and route to real handlers. The loops they close are only part of the described relationship.
- **Economic viability: Not verifiable from this audit.** Source-only; no dispatcher probe was run. A source-derived double patronage credit is proven (OB-CR-01), but no fixed-seed NAV/profit figure is claimed.

## Persona and evidence basis

- Seed: **1** (fixed). Ruleset: **`standard`**. Opening scenario: default opening state, where `extendedSystems.coop` is absent until `join_coop`. Horizon: **365 days / one crop year / 1460 ticks** (`TICKS_PER_CROP_YEAR`).
- Runtime: **not re-probed** (no dispatcher probe authorized). All claims are **source-verified** from current `src/`; published docs/artifacts are **committed-artifact** only and are not used to assert current runtime success.
- Design context read first: `README.md`, `CHANGELOG.md`, and the non-test `lat.md/*.md` map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `community-welfare.md`, `marketing-channels.md`, `finance.md`, `events-markets.md`, and siblings). `plans/`, `deferred/`, prior audit folders and `tests/**` were not used to establish status.

## Stage documents

| Stage | Topic | Verdict | Findings |
|---|---|---|---|
| [stage-01-identity-role-reachability.md](stage-01-identity-role-reachability.md) | Identity, role, co-op vs competitor | Fully functional (identity); Not functional (channel reachability as a co-op-specific sale) | OB-CR-06, OB-CR-07 |
| [stage-02-relations-channel-assignment.md](stage-02-relations-channel-assignment.md) | Best/worst relations, standing and terms | Not functional | OB-CR-05, OB-CR-06 |
| [stage-03-standing-gating-buyer-standing.md](stage-03-standing-gating-buyer-standing.md) | Standing credential and buyer standing | Partially functional | OB-CR-05 |
| [stage-04-capital-calls-schedules-capacity.md](stage-04-capital-calls-schedules-capacity.md) | Calls, deadlines, capacity | Partially functional | OB-CR-04, OB-CR-11 |
| [stage-05-task-assignment-review-delegation.md](stage-05-task-assignment-review-delegation.md) | Contract delivery validation, rollback, delegation | Partially functional | OB-CR-02, OB-CR-03 |
| [stage-06-payroll-analogue-equity-patronage.md](stage-06-payroll-analogue-equity-patronage.md) | Equity, patronage, settlement | Partially functional | OB-CR-01, OB-CR-12 |
| [stage-07-safety-delivery-gates.md](stage-07-safety-delivery-gates.md) | Grade, moisture, residue gates | Not functional | OB-CR-02 |
| [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) | Observability, improvement, co-op autonomy | Partially functional | OB-CR-04, OB-CR-08, OB-CR-09, OB-CR-10 |
| [stage-09-specific-duties.md](stage-09-specific-duties.md) | Delivery, premium, default duties | Partially functional | OB-CR-02, OB-CR-03, OB-CR-06 |
| [stage-10-elevator-buyer-interaction.md](stage-10-elevator-buyer-interaction.md) | Elevator/buyer consistency | Partially functional | OB-CR-02, OB-CR-03, OB-CR-07 |
| [stage-11-failure-modes.md](stage-11-failure-modes.md) | Named failures and guard paths | Partially functional | OB-CR-01, OB-CR-03, OB-CR-08 |
| [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) | 365-day reconciliation, invariants, second season | Not verifiable | OB-CR-01, OB-CR-04 |
| [stage-13-event-driven-equity-durability.md](stage-13-event-driven-equity-durability.md) | Event-driven equity/patronage, year-boundary durability | Partially functional | OB-CR-01, OB-CR-07, OB-CR-08 |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list with exact fixes and positive/negative regression scenarios.

**Counts: Critical 1 · High 5 · Medium 4 · Low 3.**

Top findings: OB-CR-01 (double patronage), OB-CR-02 (delivery quality bypass), OB-CR-03 (delivery obligation not bound to co-op buyer), OB-CR-04 (self-authored capital calls, no miss consequence), OB-CR-05 (split standing authority).

## Verification

See [verification.md](verification.md) for the evidence-class ledger, gate coverage, and explicit non-claims.
