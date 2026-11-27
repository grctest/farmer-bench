# Stage 5 — Coordination (beekeeper coordination)

**Status: working, with a settlement bug.** Notices genuinely change outcomes; however settlement assumes a spray even when none happened.

## Design intent

`lat.md/compliance-trade.md#Sprayer hygiene and changeover` documents `notifyPollinators`; prompt §3.5 asks whether coordination is notice-only or changes outcomes.

## What works

- `notifyPollinators` (`src/farmbench/engine/sprayer-hygiene.ts:383-413`) records a `PollinatorNoticeRecord` with field/apiary/day; it is routed as `manage_sprayer action=notify` (`tools/registry/sprayer-hygiene.ts:115-146`) with an `enableTool: manage_sprayer register` hint when the hygiene seam is missing.
- `pollinatorNoticeActive` (`sprayer-hygiene.ts:453-469`) accepts a notice within `POLLINATOR_NOTICE_VALID_DAYS = 30` (`:43`).
- The notice suppresses the drift roll (`bees.ts:848, 882`) and removes the fallout fee dock at contract settlement (`bees.ts:1317-1324` → `beekeeperFallout.coordinated` → `feeDockShare 0`). So coordination is **functional**, not notice-only.
- `crop-operations.ts:620` and `registry-work-orders.ts:1180` also consult `pollinatorNoticeActive`, extending coordination to crop spray settlement.

## What is broken / missing

- **Settlement bug:** `bees.ts:1320-1324` calls `beekeeperFallout({hivesAdjacent: true, bloomSpray: true, coordinated})` unconditionally for every delivered contract. With no notice, `feeDockShare = 0.25` regardless of whether any spray occurred (`apiary-quality.ts:859-870`). The agent is forced to notify on every pollination contract to avoid losing a quarter of the fee.
- Notices require a registered sprayer hygiene seam (`sprayer-hygiene.ts:390`), so an apiary-only agent must first call `manage_sprayer register`.

## How to fix

At settlement, derive `hivesAdjacent` from the hive seam and `bloomSpray` from an actual completed/active spray order on the target field during the contract window; only apply the fee dock when both are true and no notice exists.
