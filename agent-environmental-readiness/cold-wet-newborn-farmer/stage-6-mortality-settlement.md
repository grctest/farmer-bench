# Stage 6 — Mortality settlement (neonatal losses versus protection)

**Question:** do losses actually settle in herd state, and are they scaled to protection in place?

## What works

`herdDiscipline` returns a `HerdDiscipline` bundle (`src/farmbench/engine/livestock-husbandry.ts:62-76,350-358`) that `advanceHerdForTick` applies on the Night phase — this is **real state mutation, not a notice**:

- `headLost` from cold-wet (`livestock-husbandry.ts:317-321`) and brooder/creep (`:234,241`) is subtracted from `headAfterFox` (`livestock-tick.ts:366-368`), which becomes the herd's `head` (`:197,782-783,986`). `deaths = headAfterFox − updated.head` is then computed (`:1023`).
- `mortalityRate` (including `dMortality = discipline.mortalityRate / 4`, `livestock-tick.ts:365`) is summed into the nightly `mortalityRate` (`:803-819`) alongside colostrum/neonatal mortality (`:726-730`).
- `healthPenalty` (`dHealth`, `:364`) feeds `adjustedHealthPct` (`:905-917`).
- `yieldMultiplier` feeds milk/layer product units (`:857,862,871`); `gainMultiplier` feeds `gainKg → avgWeightKg` (`:889-899`).
- `bodyConditionScore` (`src/farmbench/engine/livestock-depth.ts:9-16`) is computed at `livestock-tick.ts:714-720` from `avgWeightKg/CAP_WEIGHT_KG`, and appended to `conditionScoreHistory` via `nextBcsHistory` (`:983-990`). Protected and unprotected herds **do diverge**: cold-wet lowers `gainMultiplier`/health → lower weight/health → lower BCS, and BCS < 3 adds `conditionMortality` (`:721-722`). `bcsTrend` is exposed through `get_herd_status` (`foundation.ts:249`), so the divergence is partly visible after the fact ([[lat.md/nutrient-herd-detail#Body condition and hazards]], [[lat.md/nutrient-herd-detail#Reserves and mortality]]).
- Discipline notices are emitted as `HUSBANDRY_DISCIPLINE` notices (`livestock-tick.ts:369-380`) and colostrum/newborn alerts exist in `get_herd_status` (`foundation.ts:278-282`).

## What is broken or missing for an agent

- **Newborn loss share is applied to the whole herd (F-03).** `headLost += Math.max(1, Math.ceil(herd.head * coldWet.newbornLossShare))` (`livestock-husbandry.ts:317-321`) uses total `herd.head`, not the number of newborns. `newborn` is a herd-level flag (`daysSinceBirth ≤ 7`, `:304-305`), so every animal in the herd is treated as a newborn once one birth is recorded. A 100-head herd at `newbornLossShare = 0.072` loses 8 head/night even if only 5 were newborn — potentially more newborns than exist. There is no `newbornHead`/cohort field in the standard path to scale by.
- **No persisted loss reconciliation.** Neither `headLost`, `newbornLossShare`, `creepLossHead` nor a cold-wet/brooder loss breakdown is stored on the herd or returned in a settlement result; only free-text notices and the aggregate `head` delta remain. An agent cannot audit whether protection paid.
- **Cold-wet losses are opt-in (F-01/F-02):** no `shelterKind` means no assessment (`:292`), so the settlement loop never runs for the most neglected herds. Creep losses only run when the agent explicitly wrote `false` (`:239`). The mechanic punishes engagement, not neglect.
- **Condition divergence is coarse and lagged.** `bodyConditionScore` is a 1–5 quantised, weight-based ratio (`livestock-depth.ts:9-16`) and `conditionScoreHistory` appends at Night only (`livestock-tick.ts:981-990`); the neonatal signal is mixed into general health/weight, so protection-vs-neglect is not isolatable in a single readout.
- **Notices arrive after the loss.** Night losses settle on the non-interactive phase; the next-day `HUSBANDRY_DISCIPLINE` notice has no enabling tool (`observe.ts:2165-2179`), so there is no "loss just landed, fix it now" loop.

## Fix

Add `newbornHead`/cohort state and multiply `newbornLossShare` by that count (clamped), not `herd.head`; persist a per-herd `neonatalLossBreakdown` (coldWet/brooder/creep/other) on settlement and echo it in `get_herd_status` and `buildObservation` with enabling tools. Make the assessment run for all newborn herds regardless of management-handle presence (F-01). Add a seeded counterfactual test asserting protected vs unprotected herds diverge in retained head, health and BCS by the end of a cold/wet window.

**Verdict for this stage:** settlement is genuinely real and multi-channel (head, mortality, health, yield, weight/BCS) — the strongest part of the audit — but it is mis-scaled, opt-in, and unauditable. See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-02, F-03, F-04.
