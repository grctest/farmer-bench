# Stage 5 — Spoilage

Check: Trace `milkSpoilageShare` from a cold-chain break into lost saleable volume and money.

## What works

`milkSpoilageShare` (`src/farmbench/engine/dairy-operations.ts:397-413`) is live at `registry-livestock-sales.ts:1021-1025`: warm-tank hours reduce `revenueCents` by the share. `tankDumpShare` is applied earlier at `:995-1004`, and a full cooler failure returns `COOLER_FAILURE` (`:996-1001`). [[lat.md/environmental-systems#Environmental readiness integration]]

## What is broken or missing for an AI agent

The two deductions are separate and neither changes inventory quantity at sale; a nightly full dump can independently book a loss via `dumpedMilkLossCents` (`dairy-operations.ts:691-718`). An agent comparing tank litres to cash must account for three paths.

## How to fix

Name each deduction in the receipt (`dumpShare`, `milkSpoilageShare`, nightly dump) so cash reconciliation is mechanical.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
