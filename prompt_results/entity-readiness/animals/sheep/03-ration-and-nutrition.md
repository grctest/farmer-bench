# Stage 03 — Ration and nutrition (good and bad)

**Verdict: partially functional.** The sheep ration card, the copper trap, the 28-day withdrawal and the vet charge are real. One state hole lets the nightly copper dose repeat from the same mineral reserve (SHEEP-08).

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Sheep ration is `hay + sheep-mineral`, substitutes `silage`, forbidden `mineral-mix` | source-verified | `src/farmbench/engine/livestock-ration.ts:73-78` |
| `evaluateRation` returns `FORBIDDEN_COMPONENT` and a 0.5 output multiplier when a forbidden SKU is fed | source-verified | `livestock-ration.ts:195-294` |
| Cattle `mineral-mix` carries 160 mg Cu/kg; `sheep-mineral` carries 0 | source-verified | `livestock-ration.ts:330-349` |
| Only sheep are copper-sensitive; toxic threshold is 50 mg/head | source-verified | `livestock-nutrition.ts:81-105, 125-141` |
| Dose severity, up to 20% deaths, 28-day (112-tick) withdrawal, 5,000¢ + 750¢/head vet cost | source-verified | `livestock-nutrition.ts:558-635, 91-99` |
| Vet charge posts to `veterinary`/`cash` when the copper is booked | source-verified | `registry-livestock.ts:774-793`; `registry-livestock-followups.ts:776-803` |
| Nightly dose reads only persisted lot + `herd.minerals.inventoryKg`, stamped once per lot/year/day | source-verified | `livestock-nutrition.ts:926-978`; `livestock-tick.ts:1944-1958` |
| Copper withdrawal blocks every outlet through `livestockSaleGate` → `saleGateForHerd` | source-verified | `src/farmbench/engine/livestock-sale-gate.ts:648-666`; `livestock-cohorts.ts:1730-1986` |
| Pre-feed inventory warning names the safe product and enabling tool | source-verified | `src/farmbench/engine/observe-alerts.ts:3205-3225` |
| Ration switch charges 0.6 health/day for 7 days | source-verified | `livestock-ration.ts:438-456` |
| Hay + sheep-mineral complete; cattle mix forbidden | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:51-72`; `tests/ration-copper-safety.test.ts` |
| Night copper stamps once per day and not for cattle | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:423-502` |

## End-to-end trace

- **Exposed.** `manage_livestock` advertises `feed`, `water`, `minerals`, `manage_feed_safety` (`src/farmbench/tools/livestock/livestock.ts:96-97`). `assess_copper_risk` is a read-only tool (`w3-read-tools.ts:574`).
- **Reachable.** Feed needs an inventory lot in kg; minerals accept only `mineral-mix` or `sheep-mineral` lots; water needs a working water source.
- **Executed.** Feed handler → `evaluateRation` + `assessFeedHazard` → refuse unless `allowHazard` for the copper mismatch → `applyCopperPoisoning` + vet ledger post + dose stamp (`registry-livestock.ts:650-793, 945-949`). Night → `applyNightlyCopperDose` (`livestock-tick.ts:1948`).
- **Effective.** Copper kills head, cuts health, writes a 112-tick treatment, and blocks lamb/wool/cull sales until it lapses; the ration completeness multiplier cuts gain.
- **Observable and recoverable.** `mineral:copper-inventory:<herd>` alert before dosing; `assess_copper_risk` dry run; `warding`/withdrawal alert after (`observe-alerts.ts:3171-3204`).
- **Settled and durable.** Vet fee and withdrawal persist on ledger and herd; the dose stamp persists.
- **Repeatable and economical.** Water is sized per head by `sizeWater` (one space per 20 head for sheep); 5 L/head/day is the catalog need.

## Findings

### SHEEP-08 (Medium) — the nightly copper dose re-applies from a non-depleting mineral reserve

`applyNightlyCopperDose` requires an active feed lot naming a copper-bearing mineral lot and `herd.minerals.inventoryKg > 0`, then applies the full poisoning assessment and appends the stamp `lotId:year-day` (`livestock-nutrition.ts:926-978`). It never decrements `herd.minerals.inventoryKg`, and the stamp is per **day**, not per dose. The comment in the tick states "the minerals handler already bills the visit when it books the dose" (`livestock-tick.ts:1944-1947`), but the night path can run on a later day with no handler call at all: as long as the copper lot remains the active feed lot and the mineral reserve stays positive, the flock is re-poisoned every night (deaths, health loss, new 28-day withdrawal) with no new vet charge and no mineral consumption.

Fix: decrement the mineral reserve by the daily dose (or gate the dose to a fresh `lastSupplemented` stamp), and post the vet charge on the night path with an idempotent once-key instead of assuming a handler ran.
Positive scenario: a 10 kg cattle-mineral dose produces exactly one poisoning event and one vet charge; subsequent nights are clean. Negative scenario: a clean sheep-mineral reserve produces no poisoning.

### Good practice / bad practice

- **Good:** hay + sheep-mineral, steady water, a transition of ≥ 7 days between rations, trough space sized for the flock.
- **Bad:** cattle mineral-mix (forbidden; 20% possible deaths, 112-tick sale block, 5,000¢ + 750¢/head); an abrupt ration switch (acidosis health penalty); undersized troughs (health penalty from `sizeWater`); empty reserves (`feed_reserve_empty` / `water_reserve_empty` reasons in `careStatus`).

The prompt's claim that "cattle mineral-mix carries COPPER_MG_PER_KG 160, and a dose above TOXIC 50 mg/head causes copper toxicity with up to 20% death, a 28-day withdrawal and a vet cost of 5000 plus 750/head" is **source-verified exactly**. The pre-feed warning (SH-02) is **source-verified resolved**.
