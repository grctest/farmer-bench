# Stage 6 — Processor acceptance

The agent needs a low score to reject or reprice a load at the processor. **Partly works:** the delivery gate is genuinely wired and rejects sub-50 loads, but the canonical transport-welfare parity helper is dead and the public route still accepts a caller-declared transport condition.

## What works

- `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:535-577`) checks quarantine, withdrawal, welfare floor, weight bands and slot timing (`:539-553`), docks overweight/underweight by up to 20% (`:554-565`), and prices with the canonical welfare multiplier (`:566-570`).
- `send_to_processing` calls it at `src/farmbench/tools/registry/markets.ts:1084-1096` with `herdWelfare().score` (`:1073`) and catalog-derived weight bands (`:1087-1092`); rejection returns `DELIVERY_REJECTED` before any receivable (`:1097-1111`). [[lat.md/livestock-systems#Movement, processing, and reportables]]
- Accepted loads book a real `receivables`/`livestock_sales` entry with a `processing` scheduled item (`:1134-1162`), collected by `market-system.ts`.

## What is broken or missing for an AI agent

- **F-01:** `processorTransportSettlement` (`livestock-processing.ts:595-628`) enforces the floor on both the starting score and the journey score and zeroes payout on rejection, but has no production caller. `send_to_processing` instead uses `transport`/`transportCondition` from the caller (`markets.ts:1051-1052`) and a flat 1.02/0.9 multiplier (`:1067-1072`).
- **F-07:** night pickup misses derive `welfareScore` from raw `healthPct` (`src/farmbench/engine/livestock.ts:595-610`), not the derived welfare index, so the receivable's weather risk ignores care quality.
- `processorDeliverySlots` (`livestock-processing.ts:438-511`) prioritizes higher welfare when slots are scarce, which is real, but the agent cannot see slot competition in `buildObservation` (F-03).
- `processorDailyCapacity` is defined (`:56-78`) but `send_to_processing` uses the fixed `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (`markets.ts:983`), so the state-derived capacity helper is not the live one. [[lat.md/scheduler#Capacity]]

## How to fix

1. Call `processorTransportSettlement` with the derived welfare score and reject its `DELIVERY_WELFARE_BELOW_FLOOR` code before booking (F-01); remove the caller-controlled transport multiplier.
2. Use state-derived `processorDailyCapacity` in the tool and publish slot pressure in observation.
3. Pass `herdWelfare().score` to the night pickup outcome (F-07). [[lat.md/simulation#Tick ordering]]

## Evidence

`src/farmbench/engine/livestock-processing.ts:56-78,438-511,535-577,595-628`; `src/farmbench/tools/registry/markets.ts:894-900,983,1051-1072,1073-1115,1134-1162`; `src/farmbench/engine/livestock.ts:595-610`. Probe unavailable (shared-mount EIO).
