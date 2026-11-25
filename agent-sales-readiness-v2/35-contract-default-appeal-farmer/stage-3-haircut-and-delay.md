# Stage 3 — Haircut and delay

The agent expects a 50% haircut on the receivable and a 30-day delay before any recovery attempt. **Ready in current source:** both constants have live callers and the haircut is now a genuine permanent loss rather than being re-booked as a full collection.

## What works

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:101`) is applied at `:740-743`; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:116`) means `recoverableCents = 0` at `:810-812`, so no full-value collection booking reverses the haircut.
- A `BUYER_DEFAULT_WRITE_OFF` notice explicitly records the permanent write-off (`marketing-contracts.ts:875-886`). [[lat.md/marketing-channels#Forward contracts and collections]]
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:109`) drives the actual due day (`:807-809`) and the `COLLECTION_PENDING` notice (`:871`), with year rollover at `:818-822`.

## What is broken or missing for an AI agent

- Because recovery is fixed at 0%, a positive `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` never affects cash timing in a real run: the `COLLECTION_PENDING` notice and scheduled collection are unreachable. The delay constant is live in code but inert by calibration.
- The economics are a policy choice (permanent 50% loss) that the agent cannot infer from the constant alone without reading `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`.

## How to fix

1. Either publish a nonzero recovery rate with a seeded test showing cash landing exactly 30 days later, or document that the delay applies only when recovery is configured and remove the unreachable notice from the default path. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified: `marketing-contracts.ts:101,109,116,740-743,807-822,871,875-886`. Fixed-seed probe unavailable (F-06). [[lat.md/finance#Ledger]]
