# The cooperative representative (FarmBench individual-entity audit)

Static audit of the **Prairie Growers Co-op** relationship for `prompts/plan-prompt/workers-13-cooperative-representative.md`, re-derived from current `src/` and `lat.md/` on 2026-12-30. No source, test, catalog, config or `lat.md/` file was modified. No fixed-seed dispatcher probe was executed (no explicit operator authorization was held in this pass).

## Verdict

**Fully functional (all sixteen audited findings implemented and verified, 2026-01-01).**

Every defect in [findings-and-fixes.md](findings-and-fixes.md) now ends in an
implemented fix with a passing targeted regression. The pre-implementation
audit verdict is kept below unchanged as the historical record.

- **Implementation summary: all enforced.** An unpaid capital call now defaults
  on the due date after the published deferral cap; a departed or failed member
  can no longer deliver, schedule/pay calls or earn patronage; the co-op
  premium reads one buyer-standing authority that
  `get_reputation('coop_contract')`, the observation and the sale result all
  publish; `deliver_to_coop` requires a contracted crop, an in-slot phase, a
  same-day booking (`SLOT_REQUIRED`), persists its settlement ticket
  (`DUPLICATE_TICKET`), gates on owner authority, and the haul matrix withdraws
  the premium when the member is ineligible; the observation and
  `get_coop_status` publish the outstanding call and point a scheduled call at
  `coop_capital_call`; `schedule_coop_capital_call` writes the year guard; the
  two published daily capacities are now one (6000 bu/day).
- **Verification: runtime-probed (targeted).** See
  [verification.md](verification.md) for the exact commands and results.
- **Original audit verdict (2026-12-30, pre-implementation, source-verified):**

  **Partially functional**

  - **Technical support: partial (source-verified).** All eleven co-op tools are registered once, agent-admitted, phase-visible and schema-covered; the co-op neighbour `neighbour-coop` is catalogued once as kind `coop`, 4.2 km north, standing 50; `coop_contract` is a separate `coop` channel and `npc-prairie` is a distinct competing NPC farm. The delivery path applies grade, moisture, safety, lien and capacity truth and settles through `sellSpotLot`/`postLedgerEntry`. However the **unpaid capital-call default is unreachable on the production Night chain**, and a **departed or failed member can still deliver and earn year-end patronage**.
  - **Economic result: partial (source-verified).** A member pays 100,000c per share, receives a 2% co-op premium once `neighbour-coop` standing reaches the `friendly` band (65) and earns 5c/bu patronage split 50/50 cash/equity at day 365. The advertised missing-call consequence (5% equity write-down, 10 standing, recoverable debt) never fires. Offsets: the standing store used for the premium is not the store `get_reputation('coop_contract')` reports, a missed delivery never touches the premium gate, and a non-member (departed/failed) can accrue patronage. No profit claim is made from the reference run or from any seed.

## Evidence classes and persona

- `source-verified` — every claim in this pass was read from current `src/` / `lat.md/`.
- `committed-artifact` — not used as current status.
- `runtime-probed` — **none**. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher run.
- `historical` — prior report stubs and prior finding ids (COOP-H1, COOP-M1..M3) are treated as leads only and re-verified against current source; prior M4..M7/L1..L3 were not present on disk and could not be cross-checked by id.

Recorded persona (source trace, not executed):

- Seed: `entity-readiness-coop-rep-2026` (chosen fixed seed for a 365-day public-dispatcher run; not run).
- Ruleset: `realism_v1` (the sole ruleset, `lat.md/architecture.md`).
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`, seed `scenario-farm-year`), difficulty standard, default observability.
- Horizon: 365 days / 4 phases per day / 1,460 ticks.
- Perspective: a member of the Prairie Growers Co-op holding bushel grain, answering the day-30 call, delivering contracted grain, collecting the premium and patronage and bearing any default. The co-op is treated strictly as a counterparty with no home-life dimension.

## Report contents

- [verification.md](verification.md) — anchor/symbol/lat verification and what was not probed.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios.
- [01-identity-and-reachability.md](01-identity-and-reachability.md) — co-op vs competitor, `coop_contract` reachability.
- [02-relations-and-channel.md](02-relations-and-channel.md) — standing bands, premium, low-standing terms.
- [03-standing-and-buyer.md](03-standing-and-buyer.md) — buyer standing, `COUNTERPARTY`, `counterpartyKind`.
- [04-capital-calls-and-capacity.md](04-capital-calls-and-capacity.md) — calls, due dates, default, delivery capacity.
- [05-assignment-and-delegation.md](05-assignment-and-delegation.md) — delivery validation, rollback, authority.
- [06-equity-patronage-settlement.md](06-equity-patronage-settlement.md) — equity, patronage, NAV, ledger.
- [07-safety-and-compliance.md](07-safety-and-compliance.md) — grade, moisture, residue and hold gates.
- [08-performance-and-autonomy.md](08-performance-and-autonomy.md) — observation, standing improvement, co-op autonomy.
- [09-duties-premium-default.md](09-duties-premium-default.md) — delivery obligation, premium, default penalty.
- [10-interactions.md](10-interactions.md) — settlement ticket parity, shared standing, `npc-prairie` isolation.
- [11-failure-modes.md](11-failure-modes.md) — unpaid call, missed delivery, standing collapse, entity confusion, premium on non-conforming grain.
- [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md) — ledger, scoring, invariants, second season.
- [13-event-durability.md](13-event-durability.md) — event-driven equity/patronage, 4.2 km neighbour, year-boundary durability.

The legacy gate-named files in this folder (`01-exposed.md` … `07-repeatable-economical.md`) are superseded by the stage documents above; they now only point at the matching stage.

## Stage verdicts at a glance

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity, role and reachability | Functional | source-verified |
| 2 | Best/worst relations and channel assignment | Partially functional | source-verified |
| 3 | Standing as gating credential and buyer standing | Partially functional | source-verified |
| 4 | Capital calls, schedules and capacity | Not functional (default leg) | source-verified |
| 5 | Task assignment, review and delegation | Partially functional | source-verified |
| 6 | Equity, patronage and settlement | Partially functional | source-verified |
| 7 | Safety and compliance (delivery) | Functional | source-verified |
| 8 | Performance, coaching and autonomy | Partially functional | source-verified |
| 9 | Grain delivery, premium and default | Partially functional | source-verified |
| 10 | Elevator, buyer and neighbour co-op interaction | Partially functional | source-verified |
| 11 | Failure modes | Partially functional | source-verified |
| 12 | Economics, invariants and repeatability | Partially functional | source-verified |
| 13 | Event-driven equity/patronage durability | Partially functional | source-verified |

> Post-implementation (2026-01-01): every stage above that was originally
> `Partially functional` or `Not functional` is now enforced; the stage text in
> each `NN-*.md` file is the original pre-implementation audit evidence and is
> left intact. See the "Implementation status" section of
> [findings-and-fixes.md](findings-and-fixes.md).

## Prior-finding cross-check

| Prior id | Prior claim | Current source check (2026-12-30) |
|---|---|---|
| COOP-H1 | Premium reads `neighbour-coop` standing while `get_reputation` reports the reputation store; a missed delivery moves only the delivery store | **Still open** — see COOP-H1 below. |
| COOP-M1 | Delivery does not require a covering same-day booking | **Still open** — `deliver_to_coop` accepts `booking === undefined`; capacity gate ignores competitor queue. |
| COOP-M2 | Settlement receipt id generated but not persisted | **Still open** — `settlementTicketId` is returned only. |
| COOP-M3 | Two published daily capacities for one buyer | **Still open** — channel `daily_capacity_units` 4000 vs receiving 6000. |
| COOP-M4..M7, COOP-L1..L3 | (prior audit text not present on disk) | Re-derived fresh; see COOP-M4..M9 and COOP-L1..L3 in `findings-and-fixes.md`. |
