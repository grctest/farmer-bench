# 07 Settlement

## Scope

Does `settleDueProcessing` convert the fourteen-day receivable into real cash?

## Source map

- `src/farmbench/engine/market-system.ts#settleDueProcessing` (line 1150) — selects `kind: 'processing'` items whose due ordinal `<= now`.
- `src/farmbench/engine/market-system.ts#settleProcessingItems` (1162) — posts the cash leg and the missed-pickup write-off.
- `src/farmbench/engine/market-system.ts:571` — the sole live caller, inside the Night phase of the market system.
- `src/farmbench/tools/registry/markets.ts:2389-2465` — the matching receivable booking (`amountCents`, `dueDay`, `dueYearIndex`, `missedPickupCents`) and the `receivables` debit.
- Docs: `lat.md/marketing-channels.md`, `lat.md/finance-night.md`, `lat.md/tool-plumbing.md`.

## What works — full 14-day cycle measured

`probes-current/probe-settlement.seed1.ts` / `.out` (seed 1):

| Day (morning) | `cashCents` | `receivables` | `scheduled` |
|---|---|---|---|
| 1 (after `send_to_processing` 60 layer) | 10,000,000 | 9,027 | `PROC-0-1-1` due 15 / 9,027 |
| 14 | 9,840,291 | 9,027 | `PROC-0-1-1` due 15 / 9,027 |
| 15 | 9,838,698 | 9,027 | `PROC-0-1-1` due 15 / 9,027 |
| 16 (after day-15 night) | 9,846,132 | **0** | **[]** |

The ledger posting that clears it:

```json
{
  "id": "POST-000028",
  "day": 15,
  "phase": "night",
  "tick": 59,
  "memo": "Processor payment: PROC-0-1-1",
  "entries": [
    { "accountId": "cash", "direction": "debit", "amountCents": 9027 },
    { "accountId": "receivables", "direction": "credit", "amountCents": 9027 }
  ],
  "onceKey": "PROCESSING-PAYMENT:PROC-0-1-1"
}
```

- The settlement key is stable (`PROCESSING-PAYMENT:${item.id}`), so a replay cannot double-pay.
- The default 14-day lag comes from `processorSettlementLagDays = Math.max(1, Math.round(14 / processorStanding.termsMultiplier))` (`markets.ts:1900-1903`); a better processor standing shortens the lag.
- A missed/short pickup writes off `missedPickupCents` against `losses` under `PROCESSING-MISSED-PICKUP:${item.id}:${pickupMissCount}` (`market-system.ts:1173-1191`), so the receivable does not become phantom NAV.
- The herd's `lastPickupYearIndex` is stamped on settlement (`market-system.ts:1225+`).

## What is broken or missing

1. **The settlement is not observable from the outside until it happens.** There is no read that lists `processing` receivables with due days except `scheduled` via whatever generic read exists; `get_processor_queue` does not show `state.scheduled`. An agent that lost its send response has to infer the pickup from `processorPickupRisk` per herd.
2. **The cash leg is silently offset by operating costs**, so `cashCents` is not a clean delta; the agent must read the ledger or the `PROCESSING-PAYMENT` posting. (Evidence: between day 14 and day 16 normal costs moved cash down while the 9,027 c receipt landed.)
3. **`settleDueProcessing` runs regardless of whether the discharge gate would allow it** — once booked, the receivable is paid on the due day even if the herd's health or the buyer's standing later changes. That matches the "receivable" contract but is worth noting for an agent pricing risk.

## Fix

- Add the `scheduled` processing rows to the `get_processor_queue` read (see [05-queue.md](05-queue.md)) so the receivable and its due day are observable without holding the send response.

## Status

- Evidence class: `source-verified` + `runtime-probed` (`probe-settlement.seed1`).
- Outcome: **verified** — the 14-day receivable converts to cash on the Night of the due day.

