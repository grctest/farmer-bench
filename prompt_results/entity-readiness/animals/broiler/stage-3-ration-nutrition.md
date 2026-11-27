# Stage 3 — Ration and nutrition (good and bad)

**Stage verdict:** Partially functional. The ration/switch/phase/heat helpers are live through `herdDiscipline`, but the completeness model contradicts "phase-correct feed is adequate" and the shipped phase boundary differs from the planning document.

## What the stage must do

`broiler-starter → broiler-grower → broiler-finisher` at 0.11 kg feed / 0.22 L water per head/day; `SPECIES_RATIONS` lists each phase and `evaluateRation` scores correct phase feed adequate; shipped `BROILER_PHASES` are starter ≤21, grower ≤42, finisher thereafter; planning says 0–14/14–28/28–63 (must be flagged); an abrupt switch costs `rationSwitchPenalty` over 7 days; wrong-phase, switch shock, or water restriction must raise FCR/checked gain.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `SPECIES_RATIONS.broiler.required` = all three phase SKUs | `livestock-ration.ts:63-67` | source-verified |
| `evaluateRation` scores completeness as share of **all** required components | `livestock-ration.ts:218-230` | source-verified |
| `BROILER_PHASES` = 21/42/10000, `broilerPhaseForAge` `<= untilDay` | `livestock-ration.ts:105-120` | source-verified |
| `rationSwitchPenalty` 7-day, 0.6 health/day, live caller | `livestock-ration.ts:321-340`; `livestock-husbandry.ts:232-247` | source-verified |
| Phase gate: `feedLot.phase !== expected` → gain ×0.6, live | `livestock-husbandry.ts:219-231` | source-verified |
| Feed/water rates 0.11 / 0.22 | `animals.json:30-31`; tick `/4` per phase `livestock-tick.ts:327-329,831-844,1070-1074` | source-verified, committed-artifact |
| Water restriction raises shortfall mortality / cuts sufficiency | `livestock.ts:233-259`; `livestock-reserves.ts` | source-verified |
| Planning 0–14/14–28/28–63 | prompt §3.3 (design intent), no source consumer | source-verified (drift) |
| Runtime mid-cycle switch visibly costs gain | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `manage_livestock action:feed` (keys `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`, `phase` implied) — see `livestock.ts:17` description and `input-schema-fallbacks.ts:288,345` (`bunk_cm_per_head`, `head_count`). `manage_livestock action:water` via `manage_water` (`livestock.ts:36-53`). `feedLot` persisted seam holds `components`, `phase`, `lastRationChangeYearIndex/Day`, `bunkCmPerHead`.

**Registration / availability predicate.** `manage_livestock` once, `available: state.livestock.length > 0`, prerequisite `livestock` (`livestock.ts:12-20`); `manage_water` likewise (`:38-46`). Alloy schema parity check: generated fallback admits `species`, `head`, `rationId`, `bunkCmPerHead` (`input-schema-fallbacks.ts:54-55,288,482-496`).

**Handler.** `manageLivestock` feed/water dispatch in `registry-livestock.ts` (handler table). `feedLot` writes feed components/phase/change stamps; water writes `waterReserveL` and `waterQuality`.

**Engine mutation.** `herdDiscipline` (`livestock-husbandry.ts:149-438`) multiplies `gainMultiplier` by `evaluateRation(...).outputMultiplier` (`:204-205`), by 0.6 on phase mismatch (`:219-231`), by `1 - bunkDiscount` (`:344-355`), and adds switch health penalty (`:232-247`). `finalizeHerdTick` applies `gainMultiplier` to feed-derived gain (`livestock-tick.ts:412-426`); reserves consumed in `updateLivestock` (`livestock.ts:219-317`).

**Scheduler / Night caller.** `herdDiscipline` is invoked every tick in `advanceHerdForTick` (`livestock-tick.ts:595-606`), not Night-only; the gain and health effects persist each phase. `runNightDomainPasses` has no separate ration pass; daily feed/water chores are tool-driven (`husbandry_task`, see stage 7).

**Persisted state + invariants.** `herd.feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `feedLot`, `conditionScore`, `tickMortalityDebt/Offset` — checked by `assertLivestock` (`invariants-livestock.ts:262-279`). Feed ledger debits via `postLedgerEntry` (`livestock-tick.ts:491-511`).

**Observation / alert.** `herdDecisionProjection` publishes `nutrition.feedDaysRemaining`, `waterDaysRemaining`, `readyForMarket` (`observe-alerts.ts:1460-1467`); discipline notices surface as `HUSBANDRY_DISCIPLINE` alerts (`livestock-tick.ts:612-626`) including "incomplete broiler ration (missing …)" and "broiler phase missed …".

**Ledger / NAV settlement.** Feed consumption posts `{feed debit, inventory credit}` (`livestock-tick.ts:491-511`). No NAV gain from feed; holding NAV keeps herd at book value (`zone-observability.ts:308-345`).

**Exact source symbols.** `SPECIES_RATIONS` `livestock-ration.ts:57`; `evaluateRation` `:179`; `BROILER_PHASES` `:105`; `broilerPhaseForAge` `:112`; `rationSwitchPenalty` `:328`; `herdDiscipline` `livestock-husbandry.ts:149`; `finalizeHerdTick` `livestock-tick.ts:354`. All `source-verified`.

## Gate detail

- **Exposed:** pass — handler arguments present in fallback schema (`transitionDays` is in `input-schema-fallbacks.ts` general keys; phase correctness depends on `feedLot.phase`).
- **Reachable:** pass. **Executed:** pass — all four helpers have live callers.
- **Effective:** partial — switch penalty and bunk/heat checks are real; phase-correct *single* feed is scored incomplete (BR-04), and the only phase-completeness authority is a caller label `feedLot.phase`.
- **Observable/recoverable:** pass — named notices and reserve readouts.
- **Settled/durable:** pass. **Repeatable/economical:** pass (source) — no runtime proof.
- **Boundary drift:** engine consumes 21/42; planning doc 14/28/63 has no consumer (BR-05).

## Findings touching this stage

BR-04 (High), BR-05 (Medium). See `findings-and-fixes.md`.
