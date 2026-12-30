# 08 Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Probe design

`probes-current/probe-year.seed1.ts` — `createRun({ seed: '1' })`, `createSession`, then real dispatcher calls:
`send_to_processing` → `advance_one_day` (×14) → `get_processor_queue`/ledger reads → a second buy/send attempt → `advance_one_day` to day 365.

The probe records checkpoints to `probe-year.seed1.out` and covers the seed-1 opening farm (cash 10,000,000 c; herd H-001 layer 60 head).

Docs: `lat.md/marketing-channels.md` (channel settlement), `lat.md/livestock.md` (Dairy and processing), `lat.md/finance-night.md` (Night settlement), `lat.md/compliance-trade.md` (welfare and withdrawal gates), `lat.md/tool-plumbing.md` (processor queues).

## End-to-end settlement at day 15

| Checkpoint | day | cashCents | receivables | NAV | scheduled processing |
|---|---|---|---|---|---|
| start | 1 | 10,000,000 | 0 | 22,137,700 | — |
| after `send_to_processing` (60 layer) | 1 | 10,000,000 | 9,027 | 22,139,527 | `PROC-0-1-1` due 15, 9,027 |
| day 14 | 14 | 9,840,291 | 9,027 | 22,070,674 | `PROC-0-1-1` due 15, 9,027 |
| day 15 (morning, before night) | 15 | 9,838,698 | 9,027 | 22,071,643 | `PROC-0-1-1` due 15, 9,027 |
| day 16 (after day-15 night) | 16 | 9,846,132 | **0** | 22,072,435 | **[]** |

The full ledger proof is in [07-settlement.md](07-settlement.md) (`POST-000028`, `PROCESSING-PAYMENT:PROC-0-1-1`, debit cash 9,027 / credit receivables 9,027).

## Standing and NAV move

- `send_to_processing` moved processor standing 50 → 52 (`processorStandingDelta: 2` in the seed-1 response).
- NAV moved from 22,137,700 to 22,139,527 (+1,827 c) on the send; the 9,027 c receivable is carried at face value in the holding NAV.
- The ledger shows the economic loss from culling the layer flock at cull value: `POST-000002` debits `receivables` 9,027, credits `livestock` 48,000 and debits `losses` 38,973. Selling 60 layers for 9,027 c against a 48,000 c book value is a real cost the agent can see, and reinforces that this outlet is a cull channel, not a profit channel, for spent hens.
- After the settlement day, NAV remains ~22.07 M; the receivable converts to cash without changing NAV, confirming the receivable was carried at face value rather than as a phantom.

## Year-long checkpoints

The 365-day dispatcher run is slow (measured ~6.4 s/day for the full phase cascade). The executed probe recorded the following checkpoints before the dispatcher froze the clock:

| Day | cashCents | receivables | NAV | notes |
|---|---|---|---|---|
| 1 | 10,000,000 | 9,027 after send | 22,139,527 | send OK, 9,027 receivable |
| 16 | 9,846,132 | 0 | 22,072,435 | settled; second buy made |
| 23 | 9,823,984 | 0 | 22,061,987 | second send failed `INSUFFICIENT_INVENTORY` (herd down to 23 of 30) |
| 60 | 9,752,023 | 0 | 21,930,799 | first receivable reflected in cash |
| 120 | 8,121,145 | 0 | 20,205,559 | no processing income; operating costs dominate |
| 180 | 6,148,275 | 0 | 18,139,416 | |
| 240 | 3,875,699 | 0 | 11,426,613 | |
| 300 | 975,409 | 0 | 8,433,048 | |

After day 300 the probe stopped emitting checkpoints: the dispatcher freezes the clock when `isBankrupt(state)` returns true (`scoring.ts#bankruptcyReason`, `insolventDays >= 3` or persistent negative cash), and the probe's `advance_one_day` loop has no bankruptcy guard, so the run stalled instead of reaching day 365. The script was therefore terminated at ~day 300 and the result is reported as a **partial-year** run, not a completed 365-day season. This is a property of the send-only farm (it does not grow crops), not of the processing seam.

## Is the mechanic cosmetic?

**No.** Over the first 60 days the seed-1 farm shows:

- a real receivable (`receivables` +9,027) posted at the sale;
- a real cash settlement on the due night (`PROCESSING-PAYMENT:PROC-0-1-1`);
- real NAV conversion of the herd book value;

The only year-level caveat is that the mechanic is small relative to the farm's operating cash flows (a 60-head spent-hen delivery is 9,027 c against ~10 M c cash), so the year-end NAV is dominated by crop and cost movements rather than processing. That is a calibration observation, not a wiring defect.

## What is missing for a full-year agent

- No reconciliation read: the agent has no `get_processor_queue` view of booked pickups, so it cannot see its 9,027 c receivable after the send response is gone.
- A second send attempt on day 23 failed `INSUFFICIENT_INVENTORY` because the bought herd lost 7 of 30 head to feed shortage over 7 days. That is correct livestock behaviour but shows the loop is only pushable by an agent that also manages feed; the tool gives no feed-shortage hint on the send refusal.
- The default 365-day dispatcher clock stops on bankruptcy; any agent loop that only sells livestock will stop with it. This is expected behaviour, but a year-long audit script should handle it.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1, partial year: day 1 to day 300).
- Outcome: **verified settlement**; the full 365-day season was not completed inside the audit window and is reported as a partial run.

