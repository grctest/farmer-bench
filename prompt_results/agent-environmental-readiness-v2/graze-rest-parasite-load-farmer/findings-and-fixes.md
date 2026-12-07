# Findings and fixes — graze-rest parasite-load farmer

Ranked Critical / High / Medium / Low. Counts: 0 Critical, 0 High, 2 Medium, 3 Low.

The prompt's central suspicion ("persisted paddock parasite load still has no priced
consequence in the herd tick") is **not current**: the tick reads the load at
`src/farmbench/engine/livestock-tick.ts:840` and prices it at `:862-945`. That stale caveat is
recorded as F76-3, not as a High.

---

## F76-1 — Medium — Drench does not reduce the paddock parasite load that drives the consequence

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`
  (drench branch `:103-182`), `src/farmbench/engine/herd-work.ts#runDrenchDecision`
  (`:443-557`), read by `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
  (`:1000-1033`).
- Why: the herd's parasite burden is the paddock's `parasiteLoad`; there is no separate
  per-herd worm burden. The drench tool bumps `healthPct` by at most 2 and records a
  withdrawal treatment, but never lowers `paddock.parasiteLoad`. The next Night tick re-reads
  the same load and re-applies the 25% intake haircut, 0.3/day health penalty and mortality.
  An agent that follows the `PADDOCK_PARASITE_LOAD` notice ("then manage_livestock
  action=drench") sees no relief in the burden.
- Exact fix: in the drench branch, after computing `result.efficacy`, find the herd's
  current paddock (`herd.paddockId ?? herd.housingId`) and write
  `parasiteLoad = parasiteLoad * (1 - result.efficacy)` (clamped 0..1) into
  `state.paddocks`. Mirror the same mutation in `runDrenchDecision` so both routes agree.
  Alternatively, give the herd its own `parasiteBurden` seam and have `parasiteLoadForHerd`
  combine it with the paddock reservoir.
- Positive regression: herd on a paddock at load 1.0, FEC-targeted rotated drench (efficacy
  0.95) → paddock load ≈ 0.05; next Night parasite loss drops by ~95%.
- Negative regression: blind repeat drench without refugia (efficacy 0.45) → load falls only
  to ≈0.55 and `RESISTANCE_RISK` is returned; a drench on a herd with no paddock leaves
  paddock state unchanged.

---

## F76-2 — Medium — Night rest clock increments rest days but never decays parasite load

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/grazing.ts#advancePaddocksNight` (`:379-440`), called
  from `src/farmbench/engine/livestock.ts:428`.
- Why: `advancePaddocksNight` updates `restDays`, forage and the ceiling, but never applies
  `PARASITE_DECAY_PER_REST_DAY`. Only `restPaddockGrowth`/`restHousingPaddock` (the explicit
  `rotate_pasture` vacated-paddock path, `housing.ts:123-157`) decays parasites. A paddock
  that simply rests while the agent does other work keeps its load, contradicting the
  documented "rest days decay it" model and the readout's `daysToClean` projection.
- Exact fix: in `advancePaddocksNight`, for a paddock that is not in `occupiedPaddockIds`,
  add `parasiteLoad: max(0, (paddock.parasiteLoad ?? 0) * PARASITE_DECAY_PER_REST_DAY)` to
  the returned record (extend the generic constraint with `parasiteLoad?: number`).
- Positive regression: load 1.0, 30 unoccupied rest nights → ≈0.21; occupied paddock keeps
  its load and `restDays` stays 0.
- Negative regression: a paddock currently grazed (`occupiedPaddockIds` contains it) is not
  decayed.

---

## F76-3 — Low — Stale prompt caveat: load now has a priced consequence

- Evidence class: source-verified (documentation drift).
- File/symbol: prompt "Current implementation notes" caveat vs
  `src/farmbench/engine/livestock-tick.ts:862-945`.
- Why: the caveat says load has no priced consequence in the herd tick; the current tick
  computes `parasiteLossCents`, a health penalty and a mortality share from it. An auditor
  trusting the caveat would mis-rank this lens.
- Exact fix: update the prompt note (and matching audit doc) to state the consequence is
  live and to point to `livestock-tick.ts#advanceHerdForTick`.

---

## F76-4 — Low — Paddock readout names `drench` as enabling tool and "per rest day" decay that the Night path does not honor

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe-views.ts#paddockCleanReadout` (`:661-687`).
- Why: `basis` promises geometric decay per rest day and `enablingTool` is
  `manage_livestock action=drench`, but Night rest does not decay (F76-2) and drench does
  not lower paddock load (F76-1). The agent is pointed at a tool that does not fix the
  stated problem.
- Exact fix: after F76-1/F76-2, keep the text; until then, change `enablingTool` to
  `rotate_pasture` (the only load-lowering path) and word `basis` as rotation-rest decay.

---

## F76-5 — Low — Parasite mortality leg is effectively negligible

- Evidence class: source-verified (calibration observation).
- File/symbol: `src/farmbench/engine/livestock-tick.ts:166` (`PARASITE_CONSEQUENCE_MORTALITY_SHARE = 0.0001`),
  applied `:939-945`.
- Why: at full load the nightly mortality share is 0.0001 (≈3.6%/year), while the intake
  and health legs dominate. This is not a bug, but it means the "parasites kill" story is
  carried almost entirely by production loss and health, not death.
- Exact fix: none required; if a stronger force is intended, raise the share through the
  calibration registry with provenance rather than editing it ad hoc.
