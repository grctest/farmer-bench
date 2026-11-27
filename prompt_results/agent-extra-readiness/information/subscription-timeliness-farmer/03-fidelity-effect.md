# Stage 3 — Fidelity effect

## Question

Does `subscriptionNoiseMultiplier` (and its focused wrappers) tighten actual readings once subscribed, rather than only updating metadata?

## Intended contract (docs)

`lat.md/information-programs.md#Sensors and subscriptions` (lines 13–17) states that `subscriptionNoiseMultiplier` "prices information services" and that `adviceSubscriptionMultiplier` / `scoutingSubscriptionMultiplier` "reduce uncertainty"; the section opener (line 15) says sensors and subscriptions "reduce noise on scouting, weather, and market signals". `lat.md/providers.md#Fidelity and perturbation` (lines 25–29) insists fidelity changes what the model sees.

## What works

- `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier:151-162` is live, not dead: it multiplies each active subscription's `noiseMultiplier`, clamps to `[0.15, 1]`, and is called by `scoutingSubscriptionMultiplier:191-206`, `adviceSubscriptionMultiplier:209-232`, `info-economy.ts#get_subscriptions:510-513` and `#run_strip_trial:814-816`.
- It reaches a real reading on the advice path. `src/farmbench/tools/registry/info-advice.ts#get_advice:157-165` computes `subscriptionMultiplier = adviceSubscriptionMultiplier(...)`, folds it into `fidelityMultiplier` and multiplies the seeded `uniform` noise at lines 167–183. The resulting `observation = adviceObservation(source.id, truth, noise)` (line 184) scales the true deviation by `(1 - accuracy)` and the noise (`info-network.ts#adviceObservation:290-317`), so the returned `value` changes.
- It reaches a real reading on the scouting path. `info-economy.ts#scout_field_visit:582-598` computes `subscriptionMultiplier = scoutingSubscriptionMultiplier(...)`, combines it with sensor noise, and passes `noiseMultiplier` into `createScoutingRecord` → `src/farmbench/engine/scouting.ts#scoutingObservation:168-228`, where the per-key standard deviation and `precision` are derived from it.
- **Seed-1 probe confirms the value changes.** `get_advice crop_consultant` before vs after `subscribe agronomy_service`: error `59.4 → 57.57`, fidelity `1 → 0.65`, returned `value 519.4 → 517.57`. `scout_field_visit nutrient`: multiplier `1 → 0.65`, `precision 0.45 → 0.643`, nitrate reading `33.315 → 33.905`. The suspected "metadata-only" seam is therefore **not** present at the reading layer.

## What is broken or missing for an AI agent

- **Fidelity is partial and not source-scoped on two paths.** `adviceSubscriptionMultiplier:209-232` maps by *source kind*, not by `coveredSourceIds`; its default branch (line 231) grants `['advisory']` noise reduction to every unrecognised kind. The seed-1 probe shows `advisory_desk` (which covers only `farm_lender` and `equipment_dealer`) improving `herd_veterinarian` fidelity `1 → 0.55` and error `24.83 → 21.93` while still charging the full `25000` visit fee. (Finding F3.)
- **Source-quality/conflict fidelity is published but dead.** `info-network.ts#adviceQualityMultiplier:339-347` — documented as "folded … by callers" — has no production caller; its inputs `#adviceBiasScore:320-325` and `#adviceConflictDiscount:328-331` are likewise only referenced by each other and the public barrels (`public/engine.ts:276-277`, `public/engine-misc.ts:82-83`). `get_advice` uses accuracy/bias but never the conflict discount, so a conflicted source's error band is not tightened less. (Finding F5.)
- **Magnitude is small relative to noise.** Despite a 35% multiplier reduction, advice error fell only ~3% (59.4 → 57.57) because the `(1 - accuracy)` spread and bias dominate. The purchase is real but weak.

## Fix

1. Scope `adviceSubscriptionMultiplier` (and `advisedLagDays`, see stage 4) by `coveredSourceIds` like `advisedVisitCostCents:165-175` already does; pass `source.id` in and return `1` when no subscription covers it.
2. Fold `adviceQualityMultiplier(source.id)` into `info-advice.ts#get_advice:162-165` (multiply into `fidelityMultiplier`) so conflict-of-interest grading is live, or delete the dead helpers and remove their barrel exports.
3. Add a regression test asserting an uncovered source's `observationFidelity === 1` after an unrelated subscription.

## Evidence citations

`src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier:151-162`, `#adviceSubscriptionMultiplier:209-232`, `#scoutingSubscriptionMultiplier:191-206`; `src/farmbench/tools/registry/info-advice.ts#get_advice:157-183`; `src/farmbench/engine/info-network.ts#adviceObservation:290-317`, `#adviceQualityMultiplier:339-347`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:582-598`; `src/farmbench/engine/scouting.ts#scoutingObservation:168-228`; probe fields `fidelityAndDelivery`, `fidelityScoping`, `scouting`.
