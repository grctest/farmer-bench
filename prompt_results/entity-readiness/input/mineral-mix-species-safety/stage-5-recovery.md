# Stage 5 — Recovery

## Scope

The sheep-correct mineral resolves the deficiency without reapplying the toxicity charge, and the withdrawal expiry is observable.

## Verdict

Source-verified **Observable and recoverable**; runtime not re-probed.

Switching to `sheep-mineral` returns a clean assessment (zero copper, sheep species scope), adds mineral inventory, lifts health by only the +0.5 supplement credit, and clears the oldest deficiency flag under the balancing rule. The pre-existing copper withdrawal is not extended or re-charged; its countdown and until-day remain projected until the clock passes. No separate "clear withdrawal" action exists (it is time-fenced), and the sale gate re-opens from state once the clock passes.

## Evidence matrix

| # | Claim | Source | Evidence class | Result |
|---|---|---|---|---|
| 5.1 | `sheep-mineral` is clean for sheep | `FEED_COMPOSITION_CATALOG['sheep-mineral']` copper 0, scope `['sheep']` (`livestock-ration.ts:345-349`); `assessCopperPoisoning` returns the clean object (580-588) | source-verified | present |
| 5.2 | No second toxicity charge on recovery | `mineralsFollowup`: only calls `applyCopperPoisoning` when `poisoning.poisoned` (775-778); clean path returns `OK` with no vet ledger and no head loss (`registry-livestock-followups.ts:868-899`) | source-verified | present |
| 5.3 | Recovery feeds the herd mineral reserve and clears a flag | `supplementMinerals` (`livestock-nutrition.ts:238`), `mineralBalancingDose` (316), `setMineralDeficiencies` (272) | source-verified | present |
| 5.4 | Health only gets the +0.5 supplement bonus | `supplementMinerals` line 258: `Math.min(100, healthPct + 0.5)` | source-verified | present |
| 5.5 | Prior copper withdrawal persists through the switch | withdrawal lives on `herd.treatments` or on individual `withdrawalUntil*`; `mineralsFollowup` never clears it; `saleGateForHerd` still sees it | source-verified | present |
| 5.6 | Withdrawal expiry is observable | `observe-alerts.ts:5355-5364` publishes `ticksRemaining`, `daysRemaining`, `untilYearIndex`, `untilDay`, `copperCause`; `withdrawalCauseView` (`observe-views.ts:6143`) | source-verified | present |
| 5.7 | Recovery recommendation is surfaced | `assessCopperRisk` returns `recommendedProductId: 'sheep-mineral'` (693); `COPPER_RISK` alert message (`observe.ts:5010`) | source-verified | present |
| 5.8 | Sale gate re-opens from state after expiry | `saleGateForHerd` computes remaining from `currentTick`; zero remaining → `OK`, then `livestockSaleGate` runs the rest of the gate chain | source-verified | present |
| 5.9 | Recovery pinned by tests | `tests/unit/engine/chunk-t6-copper.test.ts:164-200`; `tests/unit/engine/copper-herd-projection.test.ts:125-137`; `tests/unit/entity-readiness/contractors-nutritionist.test.ts:653` | committed-artifact | pass on record |

## Complete trace

| Leg | Value |
|---|---|
| Public tool | `manage_livestock action=minerals` with the `sheep-mineral` lot; read `assess_copper_risk` for the recommendation |
| Handler | `mineralsFollowup` (`registry-livestock-followups.ts:692`) |
| Mutation | `supplementMinerals` + `setMineralDeficiencies`; lot quantity/value reduced; chain-audit row `livestock-herd:feed-water` complete (872-878) |
| Night caller | Night `advanceHerdForTick` does not re-dose from `sheep-mineral` (copper 0, scope includes sheep → `applyNightlyCopperDose` returns early at 940-953) |
| Observation | `herd.mineral.copperBand === 'none'` after the clean supplement; `withdrawal` stays active with `copperCause: true` until expiry; `assess_copper_risk` reports `poisoned: false` |
| Ledger effect | None on the clean path (MIN-04: also no feed expense); prior copper vet bill remains in the historical ledger; no second charge |
| Exact symbols | `livestock-nutrition.ts#assessCopperPoisoning` (558), `#assessCopperRisk` (675), `#supplementMinerals` (238), `#mineralBalancingDose` (316), `registry-livestock-followups.ts#mineralsFollowup` (692), `livestock-sale-gate.ts#livestockSaleGate` (494) |
| Evidence class | source-verified; committed-artifact; runtime not re-probed |

## Notes

- Recovery is a **product switch plus time**, not a fee or a cure action: the only remediation for a withdrawal clock is ticking past it. This matches the published food-safety model (withdrawal periods gate sale).
- The observation's copper **band** is recomputed from `herd.minerals.lastProductId ?? 'mineral-mix'` and `inventoryKg` (`observe-alerts.ts:5005-5009`). After the switch it reads `none`, but the withdrawal's `copperCause` remains true from the persisted treatment/disease record (5015-5020), so the two surfaces agree.
- Stage-5 gate status: **Observable and recoverable** (source-complete; MIN-03, MIN-04 open).
