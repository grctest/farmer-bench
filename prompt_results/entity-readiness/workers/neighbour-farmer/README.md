# Neighbour farmer — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — NAV prices neighbour standing but donated points are undisclosed in `get_community`/`get_reputation`, whose description says relationships.

- **Technical support:** Partially functional/strong — neighbour identity, standing/complaint mechanics, unified elevator queue and lend/borrow/donation are live; trade kind allow-list and standing disclosure remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, role and reachability](stage-01-identity-role-and-reachability.md) | Functional |
| 2 | [Best and worst relations and assignment of trades](stage-02-best-and-worst-relations-and-assignment-of-trades.md) | Partially functional |
| 3 | [Standing as the gating credential, and reputation](stage-03-standing-as-the-gating-credential-and-reputation.md) | Functional |
| 4 | [Shared capacity, elevator slots and fatigue of capacity](stage-04-shared-capacity-elevator-slots-and-fatigue-of-capacity.md) | Partially functional |
| 5 | [Task assignment, review and delegation of trades](stage-05-task-assignment-review-and-delegation-of-trades.md) | Partially functional |
| 6 | [Payroll analogue: prices, terms and settlement](stage-06-payroll-analogue-prices-terms-and-settlement.md) | Functional |
| 7 | [Safety, complaints and health of the relationship](stage-07-safety-complaints-and-health-of-the-relationship.md) | Functional |
| 8 | [Performance, coaching and autonomy](stage-08-performance-coaching-and-autonomy.md) | Partially functional |
| 9 | [Specific duties: trade, lend/borrow and donation](stage-09-specific-duties-trade-lend-borrow-and-donation.md) | Partially functional |
| 10 | [Interaction with the elevator, buyer and co-op](stage-10-interaction-with-the-elevator-buyer-and-co-op.md) | Partially functional |
| 11 | [Failure modes](stage-11-failure-modes.md) | Partially functional |
| 12 | [Economics, invariants and repeatability](stage-12-economics-invariants-and-repeatability.md) | Not verifiable beyond source |
| 13 | [Event-driven durability of the relationship](stage-13-event-driven-durability-of-the-relationship.md) | Functional |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. NF-04 (High) — no authorized fixed-seed run.
2. NB-01 (Medium) — non-commercial neighbour kinds accepted as trade counterparties.
3. NB-03 / NF-03 (Low) — NAV standing disclosure and drift-exposure basis wording.

## Now-fixed items (prior gaps that no longer reproduce)

- NF-01 (elevator-slot contention) — RESOLVED: unified queue in `elevator.ts:1211-1240` with public logistics tool. _[source-verified]_
- NF-02 (standing terms) — RESOLVED: `communityTermsMultiplier` published as `termsMultiplier` and applied by `trade_with_neighbour`. _[source-verified]_
- Prior 'NPC farms do not contend for slots' claim — partially fixed with unified arena queue; standing priority still absent by design. _[source-verified]_

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — NAV prices neighbour standing but donated points are undisclosed in `get_community`/`get_reputation`, whose description says relationships.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `NB-03` — Low — Low — NAV prices neighbour standing but donated points are undisclosed in `get_community`/`get_reputation`, whose description says relationships do not af
- `NF-03` — Low — Low — `sensitive_crop=false` for Hansen; spray relevance comes from farm kind and 0.8 km proximity, not a sensitive-crop flag. `COUNTERPARTY` has no dedic
- `NF-04` — High — High — No authorized fixed-seed 365-day run; relationship profitability not runtime-probed.

Resolved since the prior audit:

- `NB-01` — **Resolved:** `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds`
- NF-01/NF-02 (already resolved) — **Re-verified fixed:** unified public elevator queue; `communityTermsMultiplier` applied by `trade_with_neighbour` (`community.ts:130-140`); named standing exports `lenderStandingTermFactor` (`credit.ts:726`) and `regulatorStandingView` (`reputation.ts:434`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
