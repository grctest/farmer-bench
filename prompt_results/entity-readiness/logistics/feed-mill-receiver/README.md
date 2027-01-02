# Feed-mill receiving destination — entity readiness audit

Individual-entity audit of the `feed_mill` receiving destination in FarmBench, executed for
`prompts/plan-prompt/logistics-01-feed-mill-receiver.md` on 2026-12-29.

## Verdict (post-remediation, 2027-01-02)

**Fully functional — all flagged findings are implemented and verified.**

- Technical support: `feed_mill` is now a ranked market channel
  (`catalog/data/markets/markets.json`), so `get_elevator_matrix` can rank, quote and select it and
  `settle_elevator` resolves its channel terms. Its own delivery slots are published, the daily
  band is charged by delivered bushels as well as bookings, the queue readout uses the feed mill's
  own band, and its receiving band loads through the validated catalog bundle (FM-01..FM-05).
- Runtime: verified by `tests/unit/entity-readiness/logistics-feed-mill-receiver.test.ts` (10
  passing tests) — schedule → haul → complete → settle at `feed_mill`, including the `SLOT_FULL`
  same-day cap and next-day reset, the queue readout, and the arena slot.
- Economics: the channel pays the exchange quote (no published premium); `feed_mill` is 24 km
  against the 18 km local elevator, so it remains the fallback when the near elevator's band is
  full, not the first choice. This is a ranking outcome, not a missing channel.

### Audit-time verdict (historical, 2026-12-29)

**Partially functional (source-verified; runtime not re-probed).**

- Technical support: the receiving key, band, canonical bind, booking gate and settlement path
  exist in current source, but `feed_mill` is not a ranked market channel, so `get_elevator_matrix`
  cannot rank or select it and `settle_elevator` gets no buyer premium/basis for it (FM-01).
  Daily band enforcement is reservation-only, and two queue/observation paths ignore the
  destination (FM-02, FM-03).
- Economic result: **not re-probed**. No fixed-seed dispatcher probe was requested or run, so no
  claim is made that a feed-mill haul or settlement succeeds or is profitable at runtime. Source
  arithmetic only: `feed_mill` is 24 km against the 18 km local elevator and carries no channel
  premium, so it costs more freight with no price offset unless a channel is added.

## Run parameters (declared, not executed)

| Parameter | Value |
|---|---|
| Seed | `feed-mill-receiver-audit-2026-12-29` (declared, unused — no runtime probe) |
| Ruleset | `standard` (run-modes difficulty tier) |
| Opening scenario | default `buildStartingState(catalog)`, year 0 / day 1 / morning |
| Horizon | 365 crop days / 1,460 ticks (one crop year) |
| Runtime probe | none (source-first audit only; `bun test` deliberately not run) |

## Evidence classes

- `source-verified` — every material claim in this report was read from the current `src/` tree.
- `committed-artifact` — used only for existing tests/catalogs already in the repository.
- `runtime-probed` — **none**. No dispatcher probe was run.
- `historical` — prior report content (superseded) and prompt "current implementation notes".

## Gate summary (audit-time baseline, 2026-12-29)

> Superseded by the post-remediation verdict above; the rows are kept as the original audit
> evidence. Post-remediation: every gate below is now **Yes** — Exposed (per-destination rows and
> `dest=feed_mill` preview), Reachable (`schedule_delivery` accepts the channel), Executed
> (delivered bushels count against the day band), Effective (catalog band), Observable and
> recoverable (feed mill ranked with distance + remaining capacity), Settled and durable (channel
> terms reach settlement), Repeatable and economical (ranking routes a second truck to the feed
> mill when the elevator is full).

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | `receivingDestinations` lists `feed_mill` free capacity; `destinations[]` and `dest=feed_mill` preview do not |
| Reachable | Yes, for a named call | `schedule_delivery dest=feed_mill` and `haul_load dest=feed_mill` accept the key |
| Executed | Partial | Booking and haul consume at `feed_mill`; delivered volume is not counted against the day band |
| Effective | Yes | Capacity comes from catalog JSON and state, never a caller label |
| Observable and recoverable | Partial | Free capacity and `SLOT_FULL` are disclosed, but feed-mill ranking/distance is not exposed |
| Settled and durable | Partial | Freight/handling/proceeds post once and NAV counts once; no buyer premium/basis for feed_mill |
| Repeatable and economical | Partial | A second truck can book `feed_mill` by name, but ranking never routes to it; delivered-today cap leaks |

## Stage verdicts

| Section-3 stage | File | Verdict |
|---|---|---|
| 1. Catalog identity | [01-catalog-identity.md](01-catalog-identity.md) | Partially functional (source-verified) |
| 2. Canonical destination | [02-canonical-destination.md](02-canonical-destination.md) | Functional (source-verified) |
| 3. Free capacity | [03-free-capacity.md](03-free-capacity.md) | Partially functional (source-verified) |
| 4. Ranking | [04-ranking.md](04-ranking.md) | Not functional for `feed_mill` (source-verified) |
| 5. Settlement | [05-settlement.md](05-settlement.md) | Partially functional (source-verified) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) and its **Implementation status** section.
All findings from the audit are now **implemented and verified**: FM-01 (High), FM-02 (Medium),
FM-03 (Medium, already fixed in tree), FM-04 (Low), FM-05/L-01 (Low), FM-06 (Low, already fixed in
tree), FM-07 (Low). Prior caveat L-02 (rival occupancy omitted from `remainingReceivingBu`)
**does not reproduce** in current source; the helper subtracts competitor occupancy for
shared-elevator keys.

## Verification and method

See [verification.md](verification.md). Method: source-first re-derivation from `TOOL_REGISTRY`
through handlers, mutations, Night callers, observations, ledger and NAV, with exact file/symbol
anchors and line references; no source, tests, catalogs, config or `lat.md/` were modified
(audit-time). The remediation pass that followed is recorded in the **Implementation status**
section of findings-and-fixes.md and the refreshed verification.md.
