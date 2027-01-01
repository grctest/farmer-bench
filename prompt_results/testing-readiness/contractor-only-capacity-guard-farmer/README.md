# Testing prompt: The contractor-only capacity-guard farmer

Audit report for `prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md`.
Re-derived from current source and a fixed-seed (`--seed 1`) zero-owned-machine
dispatcher probe on 2026-12-28.

## Post-implementation verdict (2026-12-30)

**All ten findings (F-01..F-10) are enforced.** The zero-owned-machine farmer is
now a viable contractor-only path: a booked `plant`/`drill` window completes
planting with no owned planter, the published quote equals the charged rate for
every service, `get_contractor_rate` is reachable through the dispatcher, a
zero-machine farm reports zero machine slots, `get_action_capacity` publishes
contractor crew-days, written crop/seed terms reach the booking and are checked
by `plant_field`, a failed booking bind drops its stale proposal, and
`contractorHireCents` is the one hire-cost authority. Fertilise, lime,
irrigation and baling are documented owned-equipment-only operations (no
contractor service), so the prompt's season path (plant, spray, harvest, till)
is fully contractor-coverable. See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and the post-implementation
section of [verification.md](verification.md).

The original audit verdict below is preserved as the pre-fix record.

## Verdict (original audit, 2026-12-28)

**FAIL — the contractor-only path is not a viable alternate farm.** The booking,
quote, cancellation and reputation mechanics exist and are deterministic, but a
farmer with zero owned machines cannot plant or drill a crop even after booking a
plant contractor window, so a full season cannot start. The capacity readout also
does not model contractor slots and reports a phantom machine slot when the fleet
is empty; the published market quote diverges from the charged rate for every
non-tiling service; and `get_contractor_rate` cannot be called through the
dispatcher because its published schema rejects `service` and `weekIndex`.

- Technical support: booking/cancel/reputation `runtime-probed` at seed 1; the
  dead end and quote/charge divergence are both `runtime-probed` and
  `source-verified`.
- Economic result: **not viable as shipped** — planting dead end prevents any
  crop revenue. Conditional on a working plant step, seed-1 contractor costs are
  ~720,400¢ on 40 acres against ~3,402,620¢ gross corn at 460¢/bu.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Capacity view with zero owned machines | `crew 1, machines 1 (phantom), trucks 0`; no contractor slots | `runtime-probed` + `source-verified` |
| `schedulableCrewSlots` | zero callers; `get_action_capacity` uses `crewSlotsAfterReserves` | `source-verified` |
| Quote → book → capacity drawdown | works; week-5 quote 5070 → 5300 after book, 5100 after cancel (standing −3) | `runtime-probed` |
| Cancellation | 25% of locked cost (140000→35000), one posting, standing −3, second cancel `UNKNOWN_BOOKING` | `runtime-probed` |
| Reputation | score 10→42%, 50→50%, 90→58% (pure); market remaining 45.45%→38.18% at score 10 | `runtime-probed` |
| Work-order completion | immediate harvest 7,397 bu; booked Night settlement 8,000 bu; stand cleared; ledger posted once | `runtime-probed` |
| Dead end | plant_field with a booked plant window → `NO_CAPABLE_EQUIPMENT` | `runtime-probed` |
| Quote = charge | fails for till/baling/plant/combine (e.g. till 3930 vs 2590 c/ac) | `runtime-probed` + `source-verified` |
| `get_contractor_rate` tool | dispatcher rejects `service`/`weekIndex` (`VALIDATION_ERROR`) | `runtime-probed` |

## Report contents

- [quote-book-cancel.md](quote-book-cancel.md) — quote, book, crew-day pool, non-overlap, cancellation and postings.
- [capacity-reputation-deadend.md](capacity-reputation-deadend.md) — `get_action_capacity`, `schedulableCrewSlots`, reputation coupling and the dead-end matrix.
- [work-order-completion.md](work-order-completion.md) — custom-hire work orders settling into crop state.
- [season-viability.md](season-viability.md) — fixed-seed quote table and profit check.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol-level fixes.
- [verification.md](verification.md) — anchor and evidence verification, probe summary.

## Method

- Seed `1`; starting state with `state.machinery.machines = []` (zero owned
  machinery) and the shipped catalog bundle.
- All tool calls go through the public dispatcher (`createSession` +
  `invokeTool` from `src/farmbench/runner/dispatcher.ts`), not direct handler
  calls, except where the report explicitly says "direct handler".
- Evidence classes used: `runtime-probed`, `source-verified`, `doc-verified`.
- Probe script reproduced in [verification.md](verification.md); no live model
  provider was invoked.

