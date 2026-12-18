# Processing / custom slaughter — agent-readiness audit (re-run)

Lens: **dressing yields, welfare multipliers, slots and fourteen-day receivables**, including the advertised acceptance helper that was suspected of being unwired. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface, sending animals to processing and waiting for the receivable to become cash.

## Verdict: **NOT READY** (for native tool-calling agents)

The settlement core is real: `send_to_processing` removes head and books a receivable, `settleDueProcessing` pays it into cash on Night, receivables count in NAV at par, and welfare/transport/standing multipliers change the payout. The acceptance helper is **not** dead — it has two live, enforcing callers.

What blocks readiness:

1. **The send tool is not natively callable.** Its provider schema omits `headCount`/`head` (and `transportCondition`/`transportHours`/`weightKg`) even though the prompt and committed parity specs advertise them. Text/JSON callers work; native function-calling agents get `VALIDATION_ERROR`.
2. **Slot capacity is charged to the booking day, not the pickup day.** A delivery for tomorrow consumes today's slots and blocks a delivery for today; the pickup day itself is never charged. Reproduced on seed 1.
3. **The dressed-value model is inconsistent.** `send_to_processing` applies 62/74/72% dressing; `process_livestock` applies none and pays 1.35–1.61× more for the same animal.
4. **Pickup-miss penalties strand receivable value.** The scheduled amount is cut but the receivable is never written down, so the penalty is NAV-neutral and an uncollectible asset remains. Reproduced on seed 29.
5. **The queue read is not a queue**, and the persona lens that claims to represent this scenario sells corn.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Standing and pickup risk visible; slots, queue and dressed value are not. |
| 2 | Send tool | [02-send-tool.md](02-send-tool.md) | Real mutation; provider schema cannot express a head count. |
| 3 | Acceptance helper | [03-acceptance-helper.md](03-acceptance-helper.md) | Live at two call sites and enforced; a second acceptance helper is dead. |
| 4 | Slots | [04-slots.md](04-slots.md) | Same-day cap binds; ledger keyed to the wrong day. |
| 5 | Queue | [05-queue.md](05-queue.md) | Hypothetical plan, not persisted queue depth. |
| 6 | Yield and welfare | [06-yield-and-welfare.md](06-yield-and-welfare.md) | Welfare prices; dressing is one-outlet-only. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Receivable→cash works; miss penalty unreconciled. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Lens 42 is a corn sale; no committed processing year. |

Full severity-ranked list with file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

- **source-verified** — read in this checkout, cited as `file#symbol` (or `file:line`).
- **runtime-probed** — executed here with `bun` on fixed seeds, no test suite:
  - schema export probe of `send_to_processing` / `get_processor_queue`;
  - `--seed 1` dispatcher: `send_to_processing` → Night → receivable cleared to cash;
  - `--seed 1` dispatcher: future-day booking consumes the booking day's slot budget;
  - `--seed 29` dispatcher: day-1 pickup miss cuts the scheduled amount but not the receivable.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `scripts/enabling-tools-baseline.json`.
- **not run** — the unit/golden/property suites (operator constraint) and a full 365-day season (compute constraint; the repo itself notes a full-year realism replay is impractically slow).

## Scope

Focused on the processing/receivable loop. Herd health and auction mechanics were touched only where processing reads them (sale gate, transport welfare, cull quote). No source file was modified; all output lives in this folder.
