# Stage 4 — Health reach

**Question:** does the load change intake, condition or health through the herd tick, or is it
stored but never consumed?

**Verdict: the formerly suspected dead seam is RESOLVED.** The load is read on Night and folded
into yield, gain, health, a booked realized loss and a mortality share; the resulting health
reaches NAV.

## Design intent (docs)

- `lat.md/livestock-systems.md#Predation and barn hygiene` — the Night tick raises a
  `HERD_ATTRITION` notice when predation, heat or **parasites** remove value.
- `lat.md/livestock-systems.md#Welfare and husbandry` — `drenchEfficacy`, health/welfare and the
  care-ledger FEC diagnostic.
- `lat.md/scoring.md#NAV and outcomes#Single-authority valuation adjustments` — terminal herd
  value rescales opening by surviving head, health and condition, so health reaches value once.
- Prompt's suspected dead/advisory seam: a load persisted and validated but never read by the
  herd tick.

## What works (source-verified)

- `src/farmbench/engine/livestock-husbandry.ts#989-1022` — `parasiteLoadForHerd(state, herd)`
  resolves the herd's paddock and derives:
  - `intakeFactor = 1 − 0.25 × load` (1018) — up to a 25% intake hit at load 1;
  - `healthPenaltyPerDay = 0.3 × load` (1019) — up to 0.3 health points/night;
  - `fecTargetEpg = 1500 × load` (1020) — an advisory target shown in the notice.
- `src/farmbench/engine/livestock-tick.ts#874` — `advanceHerdForTick` calls it every tick.
  Consumption is real, not a notice:
  - **Yield / gain** — `parasite.intakeFactor` multiplies `effectiveYieldMultiplier` (915-922)
    and `effectiveDiscipline.gainMultiplier` (931-940); it is the production path, so a heavy
    load directly cuts output.
  - **Health** — `dHealth = discipline.healthPenalty + parasite.healthPenaltyPerDay` on Night
    (946-948) and is written into `healthPct`.
  - **Realized loss** — `parasiteLossCents = (1 − intakeFactor) × valuePerHead × head ×
    REALIZED_LOSS_DAILY_VALUE_SHARE` on Night (901-908), summed into `realizedLossCents` (909-910)
    and published as `HERD_ATTRITION` with an enabling tool (950-963).
  - **Mortality** — `consequenceMortality = parasite.load × PARASITE_CONSEQUENCE_MORTALITY_SHARE`
    (978-984; constant `0.0001` at 157) adds a nightly mortality share.
  - **Notice** — `PADDOCK_PARASITE_LOAD` fires when `load >= 0.3` (965-977) with the FEC target.
- `src/farmbench/engine/scoring.ts#569-754` — `environmentalQualityBreakdown` computes
  `herdConditionCents += livestockNavValueCents(herd, openingHerd) - herd.valueCents` (670-678).
- `src/farmbench/engine/zone-observability.ts#321-360` — `livestockNavValueCents` rescales opening
  book value by `healthRatio` and `conditionRatio` (both bounded), so the health penalty and any
  mortality/condition drift move NAV exactly once.
- `src/farmbench/tools/registry/foundation.ts#405-408, 560-569` — `get_herd_status` reports
  drench resistance and raises a `DRENCH_RESISTANCE` alert, giving an animal-side feedback read.

## Broken / missing for an AI agent

- The FEC target (`fecTargetEpg`) is derived and published in the notice but is **not** what the
  FEC test measures (see `05-profit.md`, F2) — the diagnostic cannot confirm the load the tick
  is penalizing.
- The derived `intakeFactor`/`healthPenaltyPerDay` are not on the agent-facing observation or a
  read tool (`01-orientation.md`); an agent sees the consequences only after they settle.
- The `PADDOCK_PARASITE_LOAD` notice lacks a structured `enablingTool` (965-977), unlike
  `HERD_ATTRITION` (961-963).
- `conditionScore` drift from parasites is not separately modelled here: the health hit reaches
  NAV through `healthRatio`, while `conditionRatio` is only moved by other systems. That is a
  design choice, not a dead seam, but the prompt's "condition" hook is only partially exercised.

## Fix (exact file/symbol)

1. `src/farmbench/engine/livestock-tick.ts` (`PADDOCK_PARASITE_LOAD`, 965-977) — add
   `enablingTool: 'manage_livestock action=drench'`; add `intakeFactor`/`healthPenaltyPerDay` to
   the notice data for agent legibility.
2. `src/farmbench/engine/observe-views.ts#paddockCleanReadout` — surface the per-herd derived
   factors (see `01-orientation.md` fix 4).
3. Keep `parasiteLoadForHerd` as the single authority; any future condition-score debit should be
   applied here or in `advanceHerdForTick`, not duplicated in a tool.

**Status:** health reach is live and source-verified; the prior "derived but not debited" finding
is resolved.
