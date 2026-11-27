# Stage 1 — Orientation

Check: Does `buildObservation` show honey grade, buyer standing, capacity bands and sale terms before a sale?

## What works

`buildObservation` exposes `credentials.honeyGrade` with `grade`, `moisturePct` and `priceMultiplier`, plus `honeyBuyerPremiumPct` (`src/farmbench/engine/observe-views.ts:984-1015`), and `observe.ts:541` computes grade from hive state. `buyerStanding` counterparties appear in `observe-views.ts:1019-1030`. [[lat.md/enterprise-economics#Apiary quality]]

## What is broken or missing for an AI agent

The observation does not publish the channel capacity in pounds (`channelCapacityLb` in `buyerChannelGate`, `apiary-quality.ts:867-897`) or the band label for the apiary buyer, so an agent cannot predict a `BUYER_CHANNEL_CAP` refusal.

## How to fix

Publish `honeyChannelCapacityLb`, `saleableLb` and the standing band in the credentials slice.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
