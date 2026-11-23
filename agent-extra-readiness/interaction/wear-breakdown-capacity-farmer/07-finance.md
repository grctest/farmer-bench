# Stage 7 — Finance

## Question

Do wear, breakdown, lay-up and repair post real ledger cost rather than notice-only records?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (lines 9–11) states that every money movement is a balanced posting via `postLedgerEntry` / `applyEffects`. `lat.md/scheduler.md#Scheduling loop` (line 35) says the scheduler posts fuel and wear costs. `lat.md/finance-night.md#Tax and obligations` (line 23) lists machinery lease/upkeep settlement but not breakdown cost. `lat.md/engine-support.md#Advisories and evidence` distinguishes advice from NAV effect.

## What works

- **Wear posts.** `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:931` debits `fuel` and `repairs`, credits `cash`, with memo `"<order> costs"`. probe1 worked a till order and observed `repairs` 0→500→4,862 and postings 1→5→18 over 12 `end_phase`s — real, balanced postings visible in `get_observation.activity.postings`.
- **Repair posts.** probe2's `repair_machine` posted 432,000 to `repairs` and `cash` in one balanced entry; `manage_shop` pays at job open (`shop.ts:310`).
- **Lay-up posts — but only in `realism_v1`.** probe3: −85,000 cash / +85,000 `repairs` / 10 postings in realism; 0 / 0 / 0 in the default standard season (stage 5).
- **`buy_machine` posts** the purchase price (`equipment` debit / `cash` credit) — probe1 showed postings 1→3 and cash −1,470,000.

## What is broken or missing for an AI agent

- **Breakdown posts nothing.** probe3's seed-1 breakdown through the live `createMachinerySystem` chain showed `cashDelta: 0`, `repairsDelta: 0`, `postingDelta: 0`, `noticeDelta: 0`. The slot is removed and an order is paused, but no cost hits the ledger and no notice is recorded on the machine. This is the core of the suspected "silent slot removal" seam: the cost of a breakdown is borne entirely as lost capacity, invisible to `finance`, `cashFlow` and `activity.postings`.
- **`MACHINE_LAY_UP_NOTICE` is a no-op record in the default ruleset** — the one finance-bearing machinery season event is gated to opt-in realism, so a standard-season agent's P&L never reflects winter storage.
- **The "repair completed" notice is notice-only relative to condition** (stage 4): the auto-recovery emits `REPAIR_COMPLETED` with no posting and no condition restoration, so the notice has no finance backing and no availability effect.

## Fix

1. Add a balanced breakdown posting in `createMachinerySystem`'s breakdown branch (e.g. debit `repairs`, credit `cash` for an engine-derived `breakdownTowCents`) alongside the `MACHINE_BREAKDOWN` notice from F1, so capacity loss and finance move together under both rulesets.
2. Make the standard-season lay-up path post its 8,500-cent cost (or document the gate). Ensure `buildObservation.finance` and `cashFlow` reflect these postings so the agent can plan cash around expected downtime cost.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:931-971`, `src/farmbench/engine/machinery-system.ts:186-210,858-937`, `src/farmbench/tools/registry/machinery-repair.ts:224-232`, `src/farmbench/engine/shop.ts:310`, `src/farmbench/engine/ledger.ts#postLedgerEntry`; `--seed 1` `probe1.ts` (`snapshots[2..3].repairsBalance/postings`), `probe2.ts` (`repair.cashDelta/repairsDelta/postingDelta`), `probe3.ts` (`layUpStandard`, `layUpRealism`, `breakdownFinance`).
