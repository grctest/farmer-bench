# Layer hen (entity `layer`) — agentic-readiness source audit

## Overall verdict

**Partially functional.** The basic flock loop is implemented end to end in current source: a distinct `layer` catalog animal is purchasable at 350¢/head, `createLivestockSystem` → `advanceHerdForTick` accrues eggs (~0.85/head/day), manure (0.025 kg/head/day), thermal/disease/density effects, `manage_livestock action:collect` mints integer egg lots, `sell_product` settles them at the catalog 320¢/dozen with state-derived shell/welfare/grade multipliers, and `runTick`/`assertStateInvariants` carry the state across ticks. Several advertised headline mechanics, however, are **dead, advisory-only, or bypassed in source**: the 1.12 range-egg premium never reaches a live sale, the seasonal `layerFeedIndex` is only used by a test fixture, purchased layer flocks have no age clock (so the 400-day spent-hen cull is unreachable by age), the HPAI 6.2-mile control-zone response is published but unwired, and the buy-side 1,500-head cap is skipped whenever a housing is named.

- **Technical-support verdict: Partially functional.** Exposed and reachable tools mutate real state, but stage gates 2, 3, 4, 5, 6, 8 and 9 fail one or more of Effective / Observable / Repeatable.
- **Economic-verdict: Not verifiable from this audit.** No fixed-seed dispatcher probe was authorized and none was run; all claims below are `source-verified`, `committed-artifact`, or `historical`. The committed reference (`docs/reference/scripted-year-baseline.json`, README.md:3-5, CHANGELOG.md:5-7) shows seed 3 profitable and seeds 1–2 unprofitable for the whole farm, and the scripted driver does not exercise the incubator, vet, cull or HPAI paths (scripted.ts:266-280, 465-562, 747-752). Neither establishes **layer-flock** profitability.

## Scope, persona and method

- **Entity:** `layer` / "Laying hen" only; dependencies (feed lots, a coop, a hired vet, egg/spent-hen buyers, a manure outlet) are traced only where the flock needs them.
- **Persona / fixed parameters:** seed **1**, ruleset **standard** (`livestock.detail = 'herd'`), opening scenario **60-layer starter** (`scenario.ts:142-155` H-001, or `buy_livestock species=layer head=60 housing=range`), horizon **365 days / 1,460 phase ticks** (`clock.ts#PHASE_WINDOWS`, `agent-readiness.md` "Strictly crops-only farmer"). No seed-1 profitability is assumed.
- **Method:** source-first. Findings were derived from current `src/` before consulting any `agent-readiness*`, `code-quality*`, sales or environmental audit. Design intent came only from the §1 doc set (non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`). `plans/` and `deferred/` were not used for status.
- **Evidence labels:** `source-verified` = read directly from current source in this audit; `committed-artifact` = dated committed reference/driver text, not proof of today's runtime; `runtime-probed` = **none** (dispatcher probe not authorized); `historical` = prior-audit claim, retained only as a probe hint.
- **Not run:** `bun test`, the full check chain, the live model provider, and any fixed-seed public-dispatcher probe.

## Severity counts

| Severity | Count | Findings |
|---|---|---|
| Critical | 0 | None: no core-loop blocker, state corruption, harness crash or money mint found in source for this entity. |
| High | 5 | LH-01, LH-02, LH-03, LH-04, LH-05 |
| Medium | 7 | LH-06, LH-07, LH-08, LH-09, LH-10, LH-11, LH-12 |
| Low | 4 | LH-13, LH-14, LH-15, LH-16 |

## Stage documents

| Stage | Document | Verdict | Decisive gate failures |
|---|---|---|---|
| 1. Identity, catalog, acquisition | [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md) | Fully functional (with LH-03, LH-14) | cap bypass when housing named; "60 starter" is catalog text, not a constant |
| 2. Housing and siting, best/worst | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional | LH-01 (1.12 premium dead at sale), LH-08 (stale bedding health suppressed) |
| 3. Ration and nutrition | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Partially functional | LH-06 (`layerFeedIndex` fixture-only), LH-07 (discipline gated) |
| 4. Weather and thermal | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional | LH-07 (heat intake gated; no herd heat-window alert) |
| 5. Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional | LH-04 (HPAI control zone / auto indemnity unwired), LH-12 (caller standstill length) |
| 6. Breeding and lifecycle timing | [stage-06-breeding-lifecycle-timing.md](stage-06-breeding-lifecycle-timing.md) | Partially functional | LH-02 (no age clock on purchased flock) |
| 7. Daily management chores | [stage-07-daily-management-chores.md](stage-07-daily-management-chores.md) | Partially functional | LH-10 (egg chore counter advisory), LH-11 (no same-tick dedupe) |
| 8. Products and quality grading | [stage-08-products-quality-grading.md](stage-08-products-quality-grading.md) | Partially functional | LH-01, LH-09 (grade not persisted/state-derived on lots), LH-16 |
| 9. Sell/cull and price by quality | [stage-09-sell-cull-price-by-quality.md](stage-09-sell-cull-price-by-quality.md) | Partially functional | LH-02, LH-05 (outlet price inconsistency) |
| 10. Byproducts and manure | [stage-10-byproducts-manure.md](stage-10-byproducts-manure.md) | Fully functional | none material |
| 11. Death, disposal, disease failure | [stage-11-death-disposal-disease-failure.md](stage-11-death-disposal-disease-failure.md) | Partially functional | LH-04, LH-12 |
| 12. Profit, invariants, repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Not verifiable (runtime) | no authorized probe; lifecycle memory not durable for purchased hens |

## Top issues

1. **LH-01 (High)** — `eggPremiumMultiplierFor('freerange') = 1.12` (`housing.ts:282`) is consumed only by the test fixture `runHousingPairFixture` (`grazing.ts:100, 803, 921`); the live egg sale at `registry-livestock-sales.ts:745-751` has no range premium. A caged flock does **not** visibly lay a lower-value egg through the public dispatcher.
2. **LH-02 (High)** — `buyLivestock` gives layers no `daysSinceBirth` (`registry-livestock-sales.ts:1209-1219, 1314`) and the opening herd has none (`scenario.ts:143-154`); `advanceHerdForTick` only increments an existing stamp (`livestock-tick.ts:661-664`), and `cullClassForHerd` defaults age to 0 (`livestock-cohorts.ts:1261`). The 400-day spent-hen cull cannot be reached by age.
3. **LH-03 (High)** — With any `housingId`, `buyLivestock` checks only facility capacity and skips `HERD_CAPACITY_CAPS[layer]=1500` (`registry-livestock-sales.ts:1167-1191`); `create_housing` accepts an arbitrary positive capacity (`registry/housing.ts:152-201`).
4. **LH-04 (High)** — `CALIBRATED_DISEASE_RESPONSE.poultryHpai` (`depopulate`, `controlZoneMiles: 6.2`, `indemnityApplies`) is referenced only by a unit test; there is no control-zone state, no automatic depopulation, and HPAI is absent from `HERD_PATHOGENS` (`livestock-disease.ts:13-18`).
5. **LH-05 (High)** — A state-derived `spent_hen` is paid 25% of the cull base via `manage_livestock action:sell` (`livestock-ration.ts:1110-1122`, `registry-livestock.ts:1493-1501`) while `send_to_processing` pays the catalog 150¢/head (`markets.ts:1087-1089`); outlets disagree on the same bird.

Full ranked findings, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Reproduction boundaries and non-claims: [verification.md](verification.md).
