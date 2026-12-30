# Prompt: The used-equipment-sale farmer

Audit of FarmBench for agentic readiness under the used-equipment resale lens
(condition-scaled resale, gain/loss posting, work-order binding). Re-derived from
current source on 2026-12-29 against `prompts/sales-prompts/48-used-equipment-sale-farmer.md`.

## Verdict

**Works with high-severity defects.** The end-to-end resale mechanism is real and
reachable through the public dispatcher: `sell_machine` prices from the engine
quote (condition, hours/age, 25% used-sale haircut, 3% commission, flat 15,000c
transport), refuses caller-supplied prices (`ignoredArgs`), blocks work-order-bound
and herd-bound machines with `MACHINE_IN_USE`, posts balanced cash/equipment/gain/loss
ledger entries and updates the scored `machinery` NAV bucket. However, the book-value
leg is broken for the opening fleet: opening machines carry no `equipment` ledger
balance, so `machineBookValueCents` caps their book value at 0 and books the entire
proceeds as `other_income` gain; worse, an opening-fleet sale consumes equipment
ledger balance that belongs to a different, later-purchased machine. Pre-sale
observation also reports a book value that settlement will not use.

Evidence classes: `source-verified`, `runtime-probed` (fixed-seed `--seed 1`
dispatcher probes run 2026-12-29), `gap` (no full 365-day tick loop run).

## Evidence summary

| Check | Result | Class |
|---|---|---|
| `sell_machine` registered, dispatched, no caller price honoured | Pass | runtime-probed |
| Condition scaling `fullConditionValueCents` → `resaleValueAtCondition` | Pass | runtime-probed |
| `sellMachine` removes asset + `detachSoldMachine` + hygiene release | Pass | source-verified |
| Gain/loss posting (cash, equipment, other_income, equipment_disposal_loss) | Pass on purchased asset, FAIL on opening fleet | runtime-probed |
| `MACHINE_IN_USE` block on bound work order | Pass | runtime-probed |
| NAV machinery bucket follows sale | Pass | runtime-probed |
| `buildObservation` exposes sale quote + book before sale | Partial (4-row cap, no condition, book ≠ settlement) | runtime-probed |
| Opening-fleet book value / equipment credit | FAIL (book 0, gain = full proceeds) | runtime-probed |
| Cross-asset equipment ledger poisoning | FAIL | runtime-probed |
| Full 365-day season settlement | Not run (bounded to 24 ticks) | gap |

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

