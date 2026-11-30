# Cooperative representative — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Premium is gated by the trusted buyer band (≥85) rather than the published neighbour band; a high-standing member below 85 gets no p.

- **Technical support:** Partially functional/strong — co-op identity, capital calls, equity/patronage NAV and shared grade gates are live; premium-band divergence, actingAs default and trade-kind allow-list remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, role and reachability — co-op vs competitor](stage-01-identity-role-reachability.md) | Functional |
| 2 | [Best and worst relations and channel assignment](stage-02-relations-channel-assignment.md) | Partially functional |
| 3 | [Standing as the gating credential, and buyer standing](stage-03-standing-gating-buyer-standing.md) | Functional |
| 4 | [Capital calls, schedules and capacity](stage-04-capital-calls-schedules-capacity.md) | Functional |
| 5 | [Task assignment, review and delegation](stage-05-task-assignment-review-delegation.md) | Partially functional |
| 6 | [Payroll analogue: equity, patronage and settlement](stage-06-payroll-analogue-equity-patronage.md) | Functional |
| 7 | [Safety and compliance analogue: delivery and food-safety gates](stage-07-safety-delivery-gates.md) | Functional |
| 8 | [Performance, coaching and autonomy](stage-08-performance-coaching-autonomy.md) | Partially functional |
| 9 | [Specific duties: grain delivery, premium and default](stage-09-specific-duties.md) | Partially functional |
| 10 | [Interaction with the elevator, buyer and neighbour co-op state](stage-10-elevator-buyer-interaction.md) | Functional |
| 11 | [Failure modes](stage-11-failure-modes.md) | Partially functional |
| 12 | [Economics, invariants and repeatability](stage-12-economics-invariants-repeatability.md) | Not verifiable beyond source |
| 13 | [Event-driven equity and patronage durability](stage-13-event-driven-equity-durability.md) | Functional |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. CR-NORUN (High) — no authorized fixed-seed run.
2. CR-01/CR-02 (Medium) — trusted-band premium gate and actingAs default.
3. NB-01 (Medium) — non-commercial kinds accepted as trade counterparties.

## Now-fixed items (prior gaps that no longer reproduce)

- Prior 'no co-op equity in NAV' claim — resolved: `scoring.ts:176` includes `coopEquityValueCents`. _[source-verified]_
- Prior 'no capital-call consequence' claim — resolved: `coop-system.ts:198-243` posts default debt and equity write-down. _[source-verified]_
- Prior 'co-op and competitor conflated' claim — resolved: `COOP_NEIGHBOUR_ID` vs separate competitor catalog. _[source-verified]_

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Premium is gated by the trusted buyer band (≥85) rather than the published neighbour band; a high-standing member below 85 gets no p.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `CR-01` — Medium — Medium — Premium is gated by the trusted buyer band (≥85) rather than the published neighbour band; a high-standing member below 85 gets no premium.
- `CR-02` — Medium — Medium — Community authority defaults to `ORG_OWNER_ID` when `actingAs` is omitted; `canSupervise` only runs for a non-owner id.
- `CR-NORUN` — High — High — No authorized fixed-seed 365-day run; relationship profitability not runtime-probed.
- `NB-03` — Low — Low — NAV prices neighbour standing but donated points are undisclosed; `get_community` says relationships do not affect NAV.

Resolved since the prior audit:

- `NB-01` — **Resolved:** `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds`

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
