# Stage 3 — Execution

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Routine procedures`: dehorn, castration, tagging, hoof trimming and dental checks are "paid, skill-gated herd actions with bounded records and seeded complications"; `applyRoutineProcedure` "gates on operator skill and cash, posts the cost, rolls a complication on the `husbandry.routine` stream, and appends a bounded record to the herd". `lat.md/finance.md#Ledger` requires every money movement to be a balanced posting, and `lat.md/simulation#Farm state and invariants` requires `assertStateInvariants` on every tick.

## What works now

All core execution mechanics are live and verified with seed 1:

- **Action table dispatch.** `manage_livestock` routes `dehorn|castrate|tag_id|hoof_trim|dental` to `routineProcedureHusbandry` in `HUSBANDRY_ACTION_HANDLERS` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1395-1399`). `isRoutineProcedure` validates the action (`:1228-1230`).
- **Species gate.** `procedureAllowsSpecies` rejects illegal species (`src/farmbench/engine/routine-husbandry.ts:76-83`); probe: layer accepts `tag_id` but the catalog excludes it from dehorn/castrate/hoof-trim/dental. The handler adds an extra swine denial set (`registry-livestock-husbandry.ts:1231-1242`) that is consistent with the catalog (swine allows only castrate/tag).
- **Cash posting is real and invariant-safe.** Cost is `max(1, round(costCents * max(1, head)))` (`routine-husbandry.ts:126-129`). It posts `veterinary` debit / `cash` credit (`:148-156`) and re-derives `finance.cashCents` via `accountBalanceCents(ledger,'cash')` (`:178-180`). Probe: 10-head dehorn posted 22,000 cents and cash fell from 8,500,000 to 8,478,000; the ledger gained exactly one balanced posting.
- **Seeded complications.** `uniform(seed,'husbandry.routine',clock.day, rngPhaseCoordinate(...,'night','routine',herdId), records.length+1)` (`:133-140`). Probe found a `tag_id` complication with a variant seed (`complication:true`, health 100 -> 95).
- **Bounded records.** `HusbandryProcedureRecord` is `{id, procedureId, yearIndex, day, complication}` (`src/farmbench/engine/state/herd-state.ts:96-108`), capped at 20 (`routine-husbandry.ts:86`), and validated by `assertStateInvariants` (`src/farmbench/engine/state/invariants-extra.ts:399-411`).
- **Health effect.** `healthPct` moves by `welfareDelta - (complication ? 5 : 0)` clamped 0..100 (`routine-husbandry.ts:161-169`).

## What is broken / missing now

- **Hard 20-record ceiling.** `applyRoutineProcedure` returns `RECORD_CAP_EXCEEDED` once `records.length >= MAX_PROCEDURES_PER_HERD` (`routine-husbandry.ts:123-125`). A 365-day probe repeating procedures every 3 days got 20 successes then **101 consecutive `RECORD_CAP_EXCEEDED` rejections** — the rest of the season's routine work is silently impossible. No archival, rotation, annual reset or alert exists.
- **Complication outcome stops at a boolean.** The engine's `ProcedureResult` only carries `complication` (`:94-100`); the handler returns only `costCents` and `complication` (`registry-livestock-husbandry.ts:1260-1274`). There is no treatment id, withdrawal length, dose precision or follow-up action for the agent to act on (stage 6).
- **Acquisition path can crash the season.** Buying mature stock with `buy_livestock {species:'beef_cow_calf', head:10, adult:true}` sets `ageDays >= 450` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:879-880`), so `bornYearIndex` becomes negative (`:989-992`) and the first Night tick throws `genetics record H-002-P0-1-1 is invalid` (`src/farmbench/engine/state/invariants-advanced-systems.ts:869`, `:1094`). A technician buying adult cattle for dehorn/hoof-trim/dental hits this immediately; buying calves (no `adult`) works.
- **No dry-run preview.** `manage_livestock` is in the `livestock` domain, not in `DRY_RUN_DOMAINS` (`lat.md/tool-domains.md#Dry run`), so the agent cannot preview fee/complication/cash before committing.

## Exact fixes

1. Change herd procedure history to a bounded ring: when at 20 records, drop the oldest and append the new one (keep `MAX_PROCEDURES_PER_HERD` as retention, not a hard stop), or add an annual `yearIndex` rollover that archives old records. Keep `assertStateInvariants` cap at 20.
2. Extend `ProcedureResult` with a `complicationDetail` (treatment id, withdrawal ticks, health delta, cash cost) and have `routineProcedureHusbandry` return it; wire to `recordTreatment` (stage 6 fix).
3. Fix adult purchases in `registry-livestock-sales.ts:989-992`: clamp `bornYearIndex = Math.max(0, bornOrdinal... )` and `bornDay` into 1..365, or omit genetics records for `adult` purchases; add a regression test that buys adult cattle and ends a day without an invariant throw.
4. Add `livestock` to `DRY_RUN_DOMAINS` in `src/farmbench/tools/registry.ts` (or wrap just `manage_livestock`) so fee/complication/cash previews use cloned state.
5. Add stage-level regression tests for: species gates, exact cash/ledger equality, complication boolean, record cap rotation, and adult-purchase Night tick.
