# 04 — Housing and hygiene

Stage 4: `checkBarnHygiene`, night shelter, and whether guarding actions actually mutate state.

## What exists and works

- **Hygiene round is a real priced mutation.** `checkBarnHygiene` (`src/farmbench/engine/predation.ts`) rejects an unregistered herd (`NOT_FOUND`), charges `BARN_HYGIENE_COST_CENTS` (1,200c) through the ledger, records `bedding` and `clean` care tasks, restores `beddingConditionPct` to 95, re-rolls `pestCount` from the seed (0–5) and stamps `lastHygieneDay`.
- **Nightly drift keeps the loop live.** `advancePredationNight` lowers bedding by 1.5/night (floor 40) and adds a pest on 30% of nights (cap 8).
- **Alerts fire before the next hygiene round.** Probe P4 after 24 nights: bedding 40, pests 8, `predationIntroductionMultiplier` 1.247, alerts `predation:bedding` and `predation:pests`; after `checkBarnHygiene`: cash −1,200, bedding 95, pests 2, multiplier 1.02, alerts cleared, care tasks `['bedding','clean']`.
- **Hygiene also leaks into the milk path.** `advanceHerdForTick` feeds `herd.predation?.beddingConditionPct` into `mastitisRiskFromBedding` (`src/farmbench/engine/livestock-tick.ts` ~line 1079), so a dirty barn raises mastitis pressure.
- **Housing move is real.** `move_herd` sets `herd.housing` (`range`/`confined`) and `shelterKind` via `herdHousingSeams`, enforces capacity (`HOUSING_FULL`) and fence state (`FENCE_DOWN`).

## What is broken or missing

1. **Confinement / barn shelter does nothing to the predation seam.** (High)
   - `predationRisk` ignores `herd.housing`, `herd.housingId`, `herd.shelterKind` and `herd.predatorProofed`. Probe P2 day 90: range 1.403% and confined 1.403% were identical.
   - `HOUSING_GUIDE_MATRIX.predationTakeSharePerNight` (0 for confinement, 0.005 pasture) is declared but never read anywhere in `src/` (only `applyFoxRaid`'s `FOX_RAID_TAKE_SHARE` is used).
   - The observation alert `predation:risk:<herd>` says "recorded predation events on range housing; move to a barn or install controls" with `enablingTool: 'move_herd'` (`src/farmbench/engine/observe-alerts.ts`, line ~2127). Moving to a barn does not change the predation seam risk, so the alert's primary action is a no-op for predation.
   - **Fix:** in `predationRisk`, derive a housing factor from `herd.housing`/`shelterKind` (e.g. barn/confined = 0 or a strong reduction, pasture = matrix value) and/or make the alert point at `manage_predation action=install`; align `HOUSING_GUIDE_MATRIX` with whatever the engine actually does.

2. **`create_housing ... predatorProofed:true` is a dead write.** `create_housing` stores `predatorProofed` on `HousingState` (`src/farmbench/tools/registry/housing.ts`, ~line 371) but `move_herd` does not copy it to `herd.predatorProofed`, which is the only field `applyFoxRaid` reads. Probe P4: housing record `true`, herd field absent.
   - **Fix:** in `invokeMoveHerd`, set `predatorProofed: housing.predatorProofed === true` (and clear on non-proofed moves), or read the bound housing in `applyFoxRaid` and `herdHousingSeams`.

3. **Hygiene overdue alert only exists after the first hygiene round.** `predationAlerts` checks `current.lastHygieneDay !== undefined` before emitting `predation:hygiene-overdue`. A herd that has never been cleaned gets no overdue alert (it still gets the bedding/pest alerts at day ~21). Minor but asymmetrical.
   - **Fix:** treat `lastHygieneDay === undefined` as "never cleaned" and emit the overdue alert once bedding/pests cross the same thresholds, or count from registration day.

4. **Hygiene requires registration first, with no enabling hint.** `manage_predation action=hygiene` on an unregistered herd returns bare `NOT_FOUND` (probe P8). The tool description only says "Unregistered herds keep the existing fox-raid and care-ledger behavior", not "call register first".
   - **Fix:** return `enablingTool: 'manage_predation action=register'` on `NOT_FOUND` from `install`, `hygiene`, `dispose`, `assign_guardian` and `status` paths.

5. **No dedicated "night shelter" for the predation seam.** The only shelter mechanism is `move_herd` (`shelterKind`) and `manage_livestock action=shelter`, which affect thermal/cold-wet seams, not the predation seam (see finding 1).

## Evidence

- `source-verified`: `checkBarnHygiene`, `advancePredationNight` decay, `predationAlerts`, `herdHousingSeams`, `invokeMoveHerd`, `HOUSING_GUIDE_MATRIX`, `observe-alerts.ts` line ~2123; `lat.md/community-welfare.md#Housing and pasture`; `lat.md/livestock-systems.md#Predation and barn hygiene`.
- `runtime-probed`: P2 (housing does not change risk), P4 (hygiene mutation, drift, alerts; `predatorProofed` not propagated), P8 (tool paths and `NOT_FOUND` responses).
