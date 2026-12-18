# Stage 12 — Profit, invariants and repeatability

**Verdict: technically partial; economic viability not established.**

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe was authorized, so no 365-day run was executed and no profit figure is claimed.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `runTick` advances the clock, runs 12 physics systems in canonical order and checks invariants | source-verified | `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER` |
| The livestock system is one of the canonical slots and its Night pass drives every herd | source-verified | `src/farmbench/engine/systems.ts#createStandardSystems`; `livestock.ts#createLivestockSystem` |
| `buildObservation` projects herds, alerts, deadlines, notices and the typed herd detail | source-verified | `src/farmbench/engine/observe.ts#buildObservation`; `observe-views.ts#herdDetailView` |
| `postLedgerEntry` rejects unbalanced postings and appends a monotonic id | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| `scoreFarmRun` returns both holding and forced-liquidation NAV; livestock is haircut 0.85 on the forced basis | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `#FORCED_LIQUIDATION_HAIRCUTS` |
| `assertStateInvariants` delegates herd checks to `assertLivestock` | source-verified | `src/farmbench/engine/state/invariants.ts`; `invariants-livestock.ts#assertLivestock` |
| The annual wool stamp, breeding days, litter accumulator, genetics ledger and herd id high-water all persist on state | source-verified | `livestock-husbandry.ts:2046-2063`; `livestock-breeding.ts:305-336`; `registry-livestock-sales.ts#allocateHerdId` |
| Guard paths: out-of-range flock, cattle mineral, second shear, withdrawal sale | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts`; `tests/unit/engine/enh-sheep-shear.test.ts`; `tests/ration-copper-safety.test.ts` |
| A committed sheep entity suite exists | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts` |

## End-to-end trace

- **Exposed.** All sheep actions are registry entries in `livestock`, `animal_care`, `markets`, `housing`, `manure`, `field_work` and `machinery` domains.
- **Reachable.** Herd ownership gates the mutation tools; no sheep action needs hidden state.
- **Executed.** Handlers mutate `FarmState`; the dispatcher commits only after validation; Night systems run the herd tick.
- **Effective.** Cash, inventory, head, health, withdrawal, wool lots and movement records all persist.
- **Observable and recoverable.** `get_herd_status`, observation alerts and tool refusals name state and enabling tools.
- **Settled and durable.** Postings are balanced and once-keyed where repeated; the herd, wool lots and receivables live in `FarmState` and survive ticks and year rollover.
- **Repeatable and economical.** A second year re-opens the wool gate, continues gestation and keeps the litter remainder. This is verified by source, not by a run.

## Guard-path results (source-verified)

| Guard | Result |
|---|---|
| Buy 1 or 81 sheep | Refused (`BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`), no state or ledger change |
| Buy 81 with a large barn | Refused by the species cap first |
| Feed cattle mineral-mix to sheep | Refused unless `allowHazard`; if accepted, copper poisoning + vet bill + 112-tick withdrawal |
| Second shear in the same year | `ALREADY_SHEARED` from all three entry points, no second lot |
| Sale during copper withdrawal | `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE` before cash or head moves |
| Sell a dead animal | `DEADSTOCK_NOT_SALEABLE` |
| Unfunded purchase | `INSUFFICIENT_FUNDS` before any post |

## Economic result

**Not established.** What can be said without a run is only bounded arithmetic (**source-derived**, not a run):

- Feed need is 2 kg/head/day (`animals.json`), i.e. 730 kg/head/year; at the 30¢/kg nominal reserve value (`NOMINAL_FEED_VALUE_CENTS_PER_KG`) that is 21,900¢/head/year before pasture offsets.
- One annual clip is 8 lb at 113¢/lb × grade (B = 0.9) ≈ 814¢/head.
- A 1.5-lamb litter at the flat processor value (≈ 20,000¢ × grade) is ≈ 27,000¢/head of breeding ewes.

So the flock cannot pay from wool; it depends on lamb sales, and those numbers are exactly the ones distorted by SHEEP-01 (no growth) and SHEEP-02 (flat payout). Neither generic reference profitability nor this arithmetic establishes sheep profitability, and no fixed-seed run was performed.

## Second-cycle durability

| Item | Status |
|---|---|
| Annual shear gate | Durable: keyed on `woolLastShearYearIndex` |
| Gestation across year boundary | Durable: `breeding.daysBred` continues |
| 1.5 litter memory | Durable: `litterAccumulator` |
| Genetics memory | Durable: `state.genetics.records` with a high-water sequence |
| Herd id uniqueness | Durable: `herdIdHighWater` |
| Replacement 0.2 | Advisory for sheep (only swine's cull floor consumes it) |
| Age / lifespan | Broken for bought sheep (SHEEP-01) |
