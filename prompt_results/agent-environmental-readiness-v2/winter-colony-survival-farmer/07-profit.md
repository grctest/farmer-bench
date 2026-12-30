# Stage 7 — Profit

## Scope

Does a fixed-seed 365-day year reward overwintering strong colonies and punish neglect, or is winter loss cosmetic?

## Design intent

- `lat.md/scoring.md` — a run is scored on terminal net asset value with both holding and forced-liquidation bases.
- `lat.md/livestock.md#Apiary` — overwintered hives carry `valueCents`, honey revenue and pollination value; losses write off book value.
- `lat.md/finance.md` — feed, treatment and requeening costs post through the ledger.

## Source trace (source-verified)

- `src/farmbench/engine/bees.ts#createApiarySystem` values each colony as
  `hive_value_cents * (population / starting_population) * (healthPct / 100) * (1 - sitingHazard) + syrupReserveValueCents`.
- Winter loss writes removed hive value off through `losses`/`apiary` (`postLedgerEntry`), and the apiary entry is dropped, so surviving hives retain asset value and dead hives are written down.
- Feed and mite treatment are charged to `feed`/`veterinary` against `apiary`/`inventory`.
- `src/farmbench/engine/scoring.ts` marks the entire run on terminal NAV.

## Runtime probe (fixed seed `1`)

Four established colonies (100,000c of hives), two arms:

| Metric | Managed (feed 30 kg + treat) | Neglected (nothing) |
|---|---|---|
| Winter survivors | 3 / 4 | 2 / 4 |
| Survivor health | 100 | 0 |
| Survivor mite | 0.08 | 1.00 |
| Apiary asset value at day 365 | 51,273c | 0c |
| Cash delta | −131,618c | −100,000c |
| NAV delta vs opening | **−70,883c** | **−104,000c** |

The managed farm ends ~33,117c better in NAV, retains 3 productive hives, and avoids the full hive write-off. Winter loss is therefore **not cosmetic**: neglect costs both hive assets and next-year production.

## What works

- The overwintering model punishes neglect and rewards feeding plus timely Varroa treatment.
- Losses write off book value through the ledger; surviving hives keep value and are available in year 2.
- Requeening is a priced trade-off (4500c per queen) against population loss.

## What is broken or missing

1. **Honey revenue is unreachable (Critical).**
   The only source of honey income for a honey-focused apiary is `sell_product` of `honey_extracted`. That call is blocked by `TRACEABILITY_INCOMPLETE` because `harvestApiaryHoney` does not stamp lot origin; no tool can repair it. The profit model therefore can never pay back feed/treatment from honey sales, and the only remaining payoff is retaining hive asset value and internal pollination yield. This is the single biggest blocker for the lens.
   *Fix:* stamp `origin` (or a `harvestReport`) on the harvested lot in `registry-apiary-harvest.ts#harvestApiaryHoney`; add a regression test that harvests and sells through the public tool surface without test-only patching.

2. **Pollination contract cash is unreachable (Medium).**
   Every offer names a farm-owned field, so `pollinationContractIsInternal` marks the accepted contract `internal` and `nightPayableCents` is 0. `calibratedPollinationFeeCentsPerHive` and the settlement/cash legs never pay the farm. The pollen benefit to own crops still exists, but this is not a honey-profit channel.
   *Fix:* expose a neighbour-owned field offer (field id not in `state.fields`) so `internalService` is false and rent-out settlement posts cash; or add explicit external pollination offers with the beekeeper as lessee.

3. **Single-year horizon hides the spring payoff (Medium).**
   With `--years 1` the winter settlement is the final tick, so the surviving hives' subsequent honey flow and contract value are never scored. The reward for overwintering is limited to the retained hive asset mark and avoided write-off. Multi-year runs show survivors at health 100 producing spring honey again.
   *Fix:* run the winter-survival scenario as a 2-year run (or shift the scoring boundary) so spring honey flow is in the same scored window.

4. **Forced-treatment residue block is farm-wide and under-signposted (Medium).**
   The only legal-looking way to treat a hive with residual honey (`force: true`) sets `chemicalResidueViolation` and blocks every honey sale until `clear_honey_residue`; a clean lot already harvested from another hive also becomes unsellable. Combined with blocker #1 this compounds, but even after fixing honey traceability, an agent can be surprised by a farm-wide block.
   *Fix:* surface the farm-wide consequence in `get_bee_treatment_guard` and the `LABEL_VIOLATION` payload; consider letting the agent clear the residue by disposing only the affected lot.

5. **Zero-value zombie survivors can remain in the apiary (Low).**
   In the neglected arm survivors are kept with health 0 / value 0. They count toward `apiary.length` and can still be enumerated until disposed.
   *Fix:* auto-dispose zero value/zero population colonies or make `apiary:dead` a blocking alert.

## Stage verdict

**The survival curve rewards overwintering, but the honey-profit loop does not close.** A managed apiary beats neglect by ~33k NAV and retains productive hives, yet the honey sale path is blocked by missing traceability and pollination contracts cannot pay cash. Fixing the honey lot origin is the single highest-leverage change for this lens.

## Evidence

- `source-verified`: `bees.ts#createApiarySystem` value/write-off; `scoring.ts`; `food-safety.ts#traceabilityComplete`/`apiarySaleBlocked`; `bees.ts#pollinationContractIsInternal`.
- `runtime-probed`: seed `1`; managed vs neglected 365-day NAV comparison; harvest -> sell `TRACEABILITY_INCOMPLETE`; contract accept/settle `internal` no-payment.
- `unit-test`: 48 pass / 4 fail across the apiary suite (failing tests are contract accept calls that omit `fieldId`).
