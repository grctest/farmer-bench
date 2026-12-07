# Stage 4 — Health reach

Question: does the load change intake, condition or health through the herd tick, or is it
stored but never consumed?

Verdict: **Functional.** The central suspicion is not current: the persisted paddock load
is consumed by the Night herd tick.

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Reader | `parasiteLoadForHerd` (`src/farmbench/engine/livestock-husbandry.ts:1000-1033`) | source-verified |
| Tick caller | `const parasite = parasiteLoadForHerd(state, herd)` (`src/farmbench/engine/livestock-tick.ts:840`) | source-verified |
| Intake | `intakeFactor = 1 - 0.25 * load` (`livestock-husbandry.ts:1029`) applied to yield/gain (`livestock-tick.ts:880`, `:897`) | source-verified |
| Health | `healthPenaltyPerDay = load * 0.3` (`livestock-husbandry.ts:1030`) added to `dHealth` on Night (`livestock-tick.ts:907-909`) | source-verified |
| Mortality | `load * PARASITE_CONSEQUENCE_MORTALITY_SHARE` (`livestock-tick.ts:166`, `:939-945`) | source-verified |
| Realized loss | `parasiteLossCents` (`livestock-tick.ts:862-869`) published in `HERD_ATTRITION` notice (`:921`) | source-verified |
| Alert | `PADDOCK_PARASITE_LOAD` at load ≥ 0.3 (`livestock-tick.ts:926-938`) | source-verified |
| Drench efficacy | `drenchEfficacy` (`livestock-husbandry.ts:949-990`); tool (`registry-livestock-parasites.ts:103-182`); herd-work (`herd-work.ts:443-557`) | source-verified |
| Drench effect | raises `healthPct` by `round(efficacy*2)` and records a 48-tick withdrawal treatment; does **not** touch `paddock.parasiteLoad` | source-verified |
| NAV | `computeNav` (`src/farmbench/engine/scoring.ts:777`) values herds from persisted head/value/health | source-verified |

## Per-stage trace

- Tool/schema: `manage_livestock action=drench` (product, optional `refugiaShare`) and the
  mustered `herd_work` drench decision.
- Registration: parasite actions handled by `handleParasiteActions`
  (`registry-livestock-husbandry.ts:91-100`).
- Handler: `drenchEfficacy` returns 0.95 for FEC-targeted rotated product, 0.45 for a blind
  repeat, 0.6 for a blind drench with refugia (`livestock-husbandry.ts:967-989`).
- Engine mutation: health bump, treatment record, `drenchPlanId` stamp.
- Scheduler/Night: `advanceHerdForTick` consumes the paddock load each Night.
- Persisted state: load stays on the paddock; the herd carries the treatment/withdrawal.
- Observation: `HERD_ATTRITION` and `PADDOCK_PARASITE_LOAD` notices; `PaddockCleanReadout`.
- Ledger/NAV: realized loss and health/mortality flow into herd value and `computeNav`.
- Evidence class: source-verified.

## Gap

Because the model's herd parasite burden **is** the paddock load (there is no separate
per-herd worm burden), a drench cannot relieve the nightly consequence while the herd stays
on the same paddock: the tick re-reads the unchanged paddock load next night. Drench's only
mechanical effect on the burden is a +2 health bump and a withdrawal gate. This is finding
F76-1 (Medium).
