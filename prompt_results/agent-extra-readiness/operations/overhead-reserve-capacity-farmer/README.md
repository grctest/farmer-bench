# Overhead-reserve-capacity farmer — agent-readiness audit

**Lens:** whether per-phase overhead reserve, crew-hour slots and truck-slot bounds really
constrain dispatch, and whether the public tool surface lets an AI agent see the same bound.
**Persona:** an agent playing a seeded 365-day season through tool calls that reads
`get_action_capacity` every phase, over-hires/over-orders, and watches the reserve bind.
**Scope guardrail:** farm home life, succession, and nutrient/market tech trees are out of scope
except where crew/truck capacity changes them.

**Verdict: READY-WITH-GAPS.** The reserve is state-derived and is a real deduction from the
hours dispatch can work; machine/operator/truck exclusivity is enforced in the dispatch loop and
the activation gate. The gap is observability and parity: `get_action_capacity` publishes
`schedulableCrew` and `trucks` as gross counts (no bound-operator or bound-truck netting, no
`dispatchSlots`), one documented slot helper is dead, the default machine floor can be a phantom
slot, and the documented peak-season reserve multiplier is never exercised.

## Evidence convention

- **source-verified** — read in the current checkout, with file/symbol and a live-caller chain.
- **committed-artifact** — a doc/manifest in the repo (used as intent, not as proof of behavior).
- **historical** — the prior report in this folder, treated only as a lead.
- **runtime-probed** — none. Per operator instruction the fixed-seed dispatcher/script probe was
  **skipped**; runtime behavior was not re-probed and no tests were run. Every finding therefore
  rests on static file/symbol evidence, not on an executed season.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reserve/crew/truck numbers are published, but not the free ones. |
| 2 | Capacity report | [02-capacity-report.md](02-capacity-report.md) | Report gives gross slots; dispatch binds net slots. |
| 3 | Reserve derivation | [03-reserve-derivation.md](03-reserve-derivation.md) | Reserve is live and prorated; phase/peak parameter is dead. |
| 4 | Crew-hour slots | [04-crew-hour-slots.md](04-crew-hour-slots.md) | `availableCrewHours` is the real dispatch hours budget. |
| 5 | Schedulable slots | [05-schedulable-slots.md](05-schedulable-slots.md) | Real caps live in dispatch; `schedulableCrewSlots` has no caller. |
| 6 | Defaults | [06-defaults.md](06-defaults.md) | State overrides crew/trucks; machine floor can go phantom. |
| 7 | Overload probe | [07-overload-probe.md](07-overload-probe.md) | Static chain queues rather than over-binds (not re-probed). |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Reserve reaches settled work statically; runtime parity unproven. |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with exact
file/symbol fixes: **F1 (Medium)** capacity report omits bound operators/trucks and
`dispatchSlots`; **F2–F5 (Low)** dead slot helper, default machine floor, non-unique bound ids in
the truth view, and the unexercised per-phase/peak reserve parameter.

Primary design sources: `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Crew capacity caveat`,
`lat.md/machinery-labor.md#Hiring, morale, and comp`,
`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters#Scheduler capacity and state invariants`,
`lat.md/tools.md#Agent tools`, `lat.md/simulation.md#Phase clock`, and root `README.md`.
