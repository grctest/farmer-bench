# Landlord — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: High — High — `open_negotiation` reads generic `COUNTERPARTY.landlord` standing; leases/NAV use `landlordReputationKey` (named lessor). Good lease con.

- **Technical support:** Partially functional — named lessor, four lease forms, standing-priced NAV and expiry observability are live; negotiation standing-key divergence, cash-capped clawback and no reopen path remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, role and reachability — flag the missing named ID](stage-1-identity-role-reachability.md) | Partially functional |
| 2 | [Best and worst relations and lease assignment](stage-2-best-worst-relations-lease-assignment.md) | Partially functional |
| 3 | [Standing as the gating credential, and reputation](stage-3-standing-gating-credential-reputation.md) | Partially functional |
| 4 | [Negotiation profile and scheduling of rounds](stage-4-negotiation-profile-round-scheduling.md) | Partially functional |
| 5 | [Task assignment, review and delegation](stage-5-task-assignment-review-delegation.md) | Functional |
| 6 | [Payroll analogue: rent settlement and standing in NAV](stage-6-rent-settlement-standing-nav.md) | Partially functional |
| 7 | [Safety and compliance analogue: conservation restrictions and clawbacks](stage-7-conservation-clawbacks.md) | Partially functional |
| 8 | [Performance, coaching and autonomy](stage-8-performance-coaching-autonomy.md) | Partially functional |
| 9 | [Specific duties: lease forms](stage-9-lease-forms.md) | Functional |
| 10 | [Interaction with land, finance and events](stage-10-land-finance-events-interaction.md) | Functional |
| 11 | [Failure modes](stage-11-failure-modes.md) | Partially functional |
| 12 | [Economics, invariants and repeatability](stage-12-economics-invariants-repeatability.md) | Not verifiable beyond source |
| 13 | [Deadline observability and negotiation recovery](stage-13-deadline-observability-recovery.md) | Partially functional |
| 14 | [Year-boundary lease continuity](stage-14-year-boundary-lease-continuity.md) | Functional |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. LD-01 (High) — `open_negotiation` uses generic landlord standing instead of the named lessor.
2. LD-03/LD-04 (Medium) — cash-capped clawback and no session reopen.
3. LD-05 (Low) — NAV-description drift.

## Now-fixed items (prior gaps that no longer reproduce)

- LD-02 ('no named landlord ID') — RESOLVED: `landlord-hansen` is catalogued (`landlords.json`) and stamped as `lease.landlordId` (`scenario.ts:375`). The prompt premise is stale. _[source-verified]_
- Prior 'landlord not in NAV' claim — resolved: `scoring.ts:426-428` prices `landlordReputationKey` standing. _[source-verified]_
- Prior 'no negotiation tools' claim — resolved: `open_negotiation`/`get_negotiation_status`/`negotiate_lease`/`decide_rent_renegotiation` are exposed. _[source-verified]_

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: High — High — `open_negotiation` reads generic `COUNTERPARTY.landlord` standing; leases/NAV use `landlordReputationKey` (named lessor). Good lease con.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `LD-01` — High — High — `open_negotiation` reads generic `COUNTERPARTY.landlord` standing; leases/NAV use `landlordReputationKey` (named lessor). Good lease conduct does 
- `LD-03` — Medium — Medium — Clawback is cash-capped and coarsely triggered from any standing crop rather than the restriction code; a cash-poor breach posts no loss.
- `LD-04` — Medium — Medium — Expiry is observable but a lapsed negotiation session has no reopen path; recovery requires a fresh id.
- `LD-05` — Low — Low — `reputation.ts:7` and `tools/registry/community.ts:362` still say standing does not affect NAV, but `scoring.ts:400-428` prices landlord and neighbo

Resolved since the prior audit:

- LD-02 / named-lessor standing in NAV — **Re-verified fixed:** `landlord-hansen` is catalogued (`landlords.json`) and `landlordReputationKey` is priced by `scoring.ts:426`; `lenderStandingTermFactor` (`credit.ts:726`, live at `finance.ts:398` and `lending-night.ts:79`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
