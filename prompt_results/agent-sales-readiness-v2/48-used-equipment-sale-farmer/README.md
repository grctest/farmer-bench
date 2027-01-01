# Prompt: The used-equipment-sale farmer

Audit of FarmBench for agentic readiness under the used-equipment resale lens
(condition-scaled resale, gain/loss posting, work-order binding). Re-derived from
current source on 2026-12-29 against `prompts/sales-prompts/48-used-equipment-sale-farmer.md`.

## Verdict

**Implemented and verified.** All six original findings (F-01 through F-07) are
fixed in the current tree and covered by passing targeted tests/probes. The
end-to-end resale mechanism is reachable through the public dispatcher:
`sell_machine` prices from the engine quote (condition, hours/age, 25% used-sale
haircut, 3% commission, flat 15,000c transport), rejects caller-supplied prices,
blocks work-order-bound, herd-bound, undelivered and in-repair machines, posts
balanced cash/equipment/gain/loss ledger entries against the machine's own book
basis, and updates the scored `machinery` NAV bucket. Opening-fleet machines now
settle at their full-condition basis and the aggregate `equipment` ledger no
longer caps a machine's book value, so one sale cannot consume another asset's
basis. Pre-sale `get_observation` and `get_machinery_status` publish the same
quote, net proceeds, book basis and expected gain/loss that settlement uses.

Evidence classes: `source-verified`, `runtime-probed` (fixed-seed `--seed 1`
dispatcher probes re-run 2026-12-31), `targeted-test` (unit tests run
2026-12-31). See `findings-and-fixes.md` "Implementation status" for per-finding
files and evidence.

## Evidence summary (post-implementation)

| Check | Result | Class |
|---|---|---|
| `sell_machine` registered, dispatched, caller price rejected | Pass | runtime-probed |
| Condition scaling `fullConditionValueCents` → `resaleValueAtCondition` | Pass | runtime-probed |
| `sellMachine` removes asset + `detachSoldMachine` + hygiene release | Pass | source-verified |
| Gain/loss posting on opening fleet and purchased assets | Pass | runtime-probed + targeted-test |
| Cross-asset equipment ledger poisoning | Fixed | runtime-probed + targeted-test |
| `MACHINE_IN_USE` block on bound work order | Pass | runtime-probed |
| `MACHINE_NOT_DELIVERED` / `MACHINE_IN_REPAIR` sale gates | Pass | targeted-test |
| NAV machinery bucket follows sale | Pass | runtime-probed |
| `buildObservation` exposes condition, net proceeds, book and dropped pointer | Pass | targeted-test |
| Full 365-day season settlement | Not run (bounded tick counts) | gap |

## Report contents

- [verification.md](verification.md) — anchors, probe commands and raw results
- [01-orientation.md](01-orientation.md)
- [02-condition-scaling.md](02-condition-scaling.md)
- [03-book-value.md](03-book-value.md)
- [04-work-order-binding.md](04-work-order-binding.md)
- [05-sale-call.md](05-sale-call.md)
- [06-gain-loss-posting.md](06-gain-loss-posting.md)
- [07-nav-reflection.md](07-nav-reflection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Read `README.md` and the non-test `lat.md` design docs (`machinery-labor.md`,
  `enterprise-economics.md`, `scoring.md`) first.
- Traced every cited symbol to a live caller in `src/`.
- Ran fixed-seed `--seed 1` dispatcher probes (`sell_machine`, `buy_machine`,
  `repair_machine`, `get_observation`, `get_machinery_status`) without invoking
  an LLM provider; no full 365-day loop (bounded to 24 ticks per the run note).
- `probes/` was left untouched; probe outputs quoted here were produced in `/tmp`.

## Gaps

- No fixed-seed 365-day season loop was run. Wear only moves under worked orders
  (24 idle ticks on seed 1 left condition, engine hours, resale and NAV unchanged),
  so a full-year worked-machine sale sequence is a `gap`; the high-severity
  book-value defects are independent of season length and are proven at tick 0.

