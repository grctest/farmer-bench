# Stage 04 - Autonomy, failure modes, economics and repeatability (stages 8, 11, 12)

Evidence class: **source-verified**; no fixed-seed run was executed, so this
document proves support and impossibilities, never runtime success.
Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Performance, coaching and autonomy

**Verdict: partially functional.**

- The agent can see the relationship: `get_community` (standing, band,
  complaints), `get_reputation` (per-counterparty score), `get_coop_status` /
  `get_coop_equity` (equity, haircut, shares, calls, patronage),
  `get_upcoming_obligations` (call payables and `coopDefaultExposure`), and the
  observation co-op block (`engine/observe.ts:3823-3895`) with an
  `enablingTool` and a `prerequisite` string.
- Coaching is only directional: consistent deliveries (+2 each) and paid calls
  raise neighbour standing, and standing >= 65 unlocks the premium. There is no
  target, no scorecard and no advice beyond the next-tool hint.
- Autonomy is real but asymmetric: the world issues calls on day 30
  (`coop-system.ts:114`), defers, defaults (`:283`), schedules failure
  (`:148`) and writes equity down (`:469`) without the member. The member
  cannot negotiate terms, and a defaulted member's standing does not silently
  reset: the default marker persists and the year-end failure path is one-way.
- Next-action accuracy has one stale hint after a cap-reached default
  (`COOP_L2`-style, see COOP-L3).

## Stage 11 - Failure modes

**Verdict: partially functional.** Each named failure is real but only some are
consequential to the co-op relationship.

| Named failure | Real? | Consequence | Guard fails safely? |
|---|---|---|---|
| Unpaid capital call | Yes | 7-day deferrals, then default: 5% equity write-down, -10 standing, -10 reputation, debt marker (`coop-system.ts:195-275`) | Yes: bounded write-down, once-keyed, no cash mint |
| Missed delivery default | Only generic | 8 c/bu cash penalty + delivery standing hit (`market-system.ts:1026-1139`); no co-op default, no equity or premium effect (COOP-M4) | Yes: no cash mint; but not a co-op default |
| Standing collapse | Yes | Band falls, premium lost at <65; buyer suspension at blended <15 (`buyer-standing.ts:160`) | Yes: clamped 0..100 |
| Wrong-entity confusion with `npc-prairie` | Not reachable | `counterpartyKind` separates them; no shared alias | N/A |
| Premium on non-conforming grain | Guarded | Conforming bushels only; moisture shrink and severe-moisture rejection; food-safety block; sample grade settles at elevator quote | Yes: no premium on rejected/held lots |

Recovery is actionable through public tools: `coop_capital_call` / `pay_coop_call`
for calls, `deliver_to_coop` for delivery, `join_coop` after failure. Cross-year
recovery is the exception (COOP-M5).

## Stage 12 - Economics, invariants and repeatability

**Verdict: not verifiable (economics); functional (invariants/repeatability support).**

- Technical support: `assertStateInvariants` runs every tick
  (`engine/tick.ts:117`) and includes `assertCoopState`
  (`state/invariants.ts:210,253-292`): equity equals the ledger asset, delivered
  covers patronized, one patronage per year. `postLedgerEntry`
  (`engine/ledger.ts`) refuses unbalanced entries, so co-op postings cannot
  mint cents. The year boundary keeps all co-op fields, so a second season is
  durable by construction; existing committed tests cover the seam
  (`tests/unit/entity-readiness/workers-cooperative-representative.test.ts`,
  `tests/unit/engine/enh-coop-capital-calls.test.ts` - committed-artifact, not
  executed here).
- Economic arithmetic (source-derived, not a run): membership 100,000 c;
  patronage 5 c per conforming bu (2.5 c cash + 2.5 c equity valued at 85% =
  2.125 c NAV); premium 2% only at standing >= 65; annual call 10% of equity;
  default forfeits 5% of equity and 10 standing; departure forfeits all equity.
  Whether one seed profits is undetermined - no 365-day run was executed.
- Repeatability: a second season can re-issue a call (year-derived id), patronage
  is once per year, and the failure marker is year-scoped. Guard paths (deferral
  cap, rejoin cooldown, failure write-down) are once-keyed. The one non-repeatable
  recovery is the cross-year debt marker (COOP-M5).
