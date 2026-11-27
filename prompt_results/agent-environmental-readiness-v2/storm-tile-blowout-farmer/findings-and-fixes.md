# Findings and fixes — storm-tile-blowout farmer

Severity-ranked from an original source re-analysis of the current tree. No runtime probes (`bun` unavailable); no live model provider used. Profit evidence is the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-49-01 | Critical | `drainedWaterloggingFactor` 0.85 WFPS threshold unreachable under shipped physics; drainage/blowout has no yield effect. | 3, 7 |
| F-49-02 | High | No drainage-aware opening; lens is opt-in behind a $38k `install_tile` with no surfaced prerequisite. | 1, 5 |
| F-49-03 | Medium-High | No drainage/blowout counterfactual or driver; no scored payoff. | 7 |
| F-49-04 | Medium | Sediment wired but economically negligible; no waterway maintenance spend or observation. | 6 |
| F-49-05 | Low | `agronomy.ts.new` duplicate and several uncalled tile/annual-maintenance helpers remain. | 5 |

---

## F-49-01 — Critical — drainage capacity never reaches yield

- **Evidence:** `src/farmbench/engine/agronomy.ts:848` computes `wfps = dynamicWaterFilledPoreSpace(erodedSoil)` from `crop-zones.ts:1157-1167` (`waterMm / (saturation*1000)`), and passes it to `drainedWaterloggingFactor` at `agronomy.ts:973-978`. The helper only relieves stress above WFPS 0.85 (`tile-drainage.ts:216-218`), but `soil.ts:157-173` caps field capacity at 120–260 mm while saturation pore volume is 240–510 mm, and `updateSoilWithFlux` drains above field capacity (`soil.ts:461-479`). Max attainable WFPS ≈ 0.5–0.7.
- **Why it blocks:** a blowout cuts the effective coefficient to 15% (`tile-drainage.ts:123`) but yield, lot value and NAV are identical tiled vs blown; the persona's core mechanic is cosmetic for settlement.
- **Fix:** rescale `drainedWaterloggingFactor` to the plant-available-water domain used by `isTrafficable` (`waterMm` vs `fieldCapacityMm`/wilting point) and retune the relief band; add a seed-1 blown-vs-repaired counterfactual asserting lower physical quality, yield and NAV for the blown field.

## F-49-02 — High — lens is opt-in behind a large install

- **Evidence:** `src/farmbench/engine/scenario.ts` fields carry no `drainage` (base around `:439`); the only producer is `install_tile` at `acres * 95,000` cents (`tools/registry/field-work.ts:872-1011`), refused on frozen ground.
- **Why it blocks:** an agent that never installs tile sees no blowouts and cannot practise the strategy; an agent that installs pays a cost current economics never repay.
- **Fix:** ship a drainage-aware starting scenario/driver or advertise `install_tile` as an enabling tool in `buildObservation` for wet fields.

## F-49-03 — Medium-High — no scored payoff

- **Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12` has no drainage lens; `scenario-library.ts`/`lifecycle-drivers.ts` have no tile/drainage driver; reference seed 1 `profitCents = -470673`.
- **Why it blocks:** no published evidence a drainage-smart agent beats a naive one.
- **Fix:** add tiled+repaired / tiled+neglected / untiled arms on seed 1 and publish the NAV ordering band.

## F-49-04 — Medium — sediment consequence negligible

- **Evidence:** `src/farmbench/engine/agronomy.ts:770-783` calls `waterwaySedimentLossKgHa`, but the nightly debit is `min(0.002, (erosionLossKgHa/365)/100_000)` (`:784-792`). `waterwayConveyanceShare` and `waterwayAnnualMaintenanceCents` (`tile-drainage.ts:250,473+`) have no callers.
- **Why it blocks:** "sediment leaving waterways" has no material consequence or spend path for the agent.
- **Fix:** add a priced sediment/yield debit and a `maintain_waterway` action; expose `waterwaySedimentLossKgHa` in observation.

## F-49-05 — Low — dead/duplicate code

- **Evidence:** `src/farmbench/engine/agronomy.ts.new` still exists with a stale blowout block; uncalled helpers include `waterwayConveyanceShare` (`tile-drainage.ts:250`), `decayTileCondition` (`:472`), `tileAnnualMaintenanceCents` and `waterwayAnnualMaintenanceCents`.
- **Why it blocks:** drift hazard and ambiguous ownership of "drainage capacity".
- **Fix:** delete the duplicate file and wire or remove the uncalled helpers; regenerate the unused-exports baseline.

## Resolved since the prior audit

- Storm wind trigger is reachable: `weatherForRunDay` gusts on ≥20 mm days (`weather.ts:1490-1501`) and `fieldWeather` preserves wind (`weather.ts:659-666`); `stormTileBlowoutProbability` is called each tick (`agronomy-field-weather.ts:98-104`). Old F-01 closed.
- `drainedWaterloggingFactor` now receives dynamic (not static-saturation) WFPS (`agronomy.ts:848`). Old F-02 partially closed — the helper is wired but its threshold is unreachable (F-49-01).
- `waterwaySedimentLossKgHa` has a live caller (`agronomy.ts:770-780`). Old F-03 partially closed.
- `repair_tile` is a registered, priced tool (`registry/infrastructure.ts:624-688`) and `get_drainage_risk` publishes capacity and probability (`:585-620`). Old F-04/F-08 substantially closed.
- Nightly blowout is wired through the standard tick (`agronomy-field-weather.ts:84-155`, `agronomy.ts:640-651`). Old F-09/core spine preserved.

## Recommended fix order

1. F-49-01 — make drainage capacity reach yield; without this no repair decision matters.
2. F-49-02, F-49-03 — ship a drainage-aware opening and publish a repaired-vs-neglected counterfactual.
3. F-49-04 — price sediment and add a waterway maintenance path.
4. F-49-05 — remove the duplicate file and dead helpers.
