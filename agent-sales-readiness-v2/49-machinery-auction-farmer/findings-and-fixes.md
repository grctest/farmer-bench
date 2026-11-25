# Findings and fixes — machinery-auction farmer

Severity-ranked findings from a source-verified v2 re-analysis of the machinery-auction loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; tool registration, schema expressibility, work-order binding, reserve/settlement/relist settlement and committed artifacts were checked. One fixed-seed `--seed 1` probe was attempted and blocked by injected `Input/output error` on `bun`/`src/**` after several retries; **no runtime result is claimed**, and no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Observation hammer estimate uses a different RNG seed and book basis than settlement; reserve guidance is not authoritative. | 1, 2, 6, 7 |
| F-02 | Medium | Hammer keyed to settlement day, not listing day; waiting silently re-prices the lot; no listing expiry. | 2, 5, 7 |
| F-03 | Medium | Failed `not_sold`/`relisted` listings are invisible in `sales.auctions`; no enabling relist alert. | 1, 3, 5 |
| F-04 | Medium | Gain/loss book basis differs from hammer book; no `navDeltaCents`; no standing/receivable path. | 4, 8 |
| F-05 | Low | `MACHINE_IN_USE` checked at list but not settle; lien guard inert; no work-order id in rejection. | 3, 5, 6 |
| F-06 | Medium | Published auction scenario has no reserve failure/relist and loses 363,522¢; baseline prose drifted. | 8 |
| F-07 | Info (works) | Live list/settle/relist, engine-authoritative hammer, real cash/equipment/NAV settlement, relist fee charged, caller price inexpressible. | 2–6 |
| F-08 | Info | Fixed-seed probe unreproducible here (EIO); all findings source-verified + committed artifact. | all |

---

## F-01 — Medium-High — observation hammer is not the settlement hammer

- **Evidence:** `observe-views.ts:491` derives the estimate seed via `energyWeatherSeedForState(state)`, which returns a `canonicalHash` of climate regime + field ids because no source assigns `runConfig.weatherSeed` (`diversified-enterprises.ts:117-129`). Settlement uses `context.seed` (`machinery-auction.ts:174-175`; `dispatcher.ts:553`). Observation book is `machineBookValueCents(machine)` (`observe-views.ts:497-498`); settlement book is `fullConditionValueCents(machine)` (`machinery-auction.ts:179`). Both call `auctionHammerWithReserve` (`machinery.ts:1257-1274`), so only the inputs diverge.
- **Effect:** `sales.auctions[].grossEstimateCents` and `reserveMet` can disagree with the realized hammer by up to ±10% noise (and more for used machines bought with options), so a reserve chosen from the estimate can fail and burn the 7,500¢ relist fee.
- **Fix:** use one seed (pass `options.seed` into `buildObservation` or assign `runConfig.weatherSeed`) and `fullConditionValueCents` in the observation estimate; add a read-only `get_auction_quote` with the same inputs.

## F-02 — Medium — settlement-day RNG and no listing expiry

- **Evidence:** `auctionRealisedGrossCents` draws on the `day` supplied by the caller (`machinery.ts:1181-1224`); settlement passes `state.clock.day` (`machinery-auction.ts:186-187`) while `listing.listedDay`/`listedYearIndex` (`:98-99`) are stored but never read at settle. No auction event/expiry exists in `events.ts` or `observe.ts`. [[lat.md/simulation#Determinism]]
- **Effect:** waiting changes the hammer with no signal; a failed listing never closes on its own; "same hammer settles twice" is false across days.
- **Fix:** use the listing-day coordinates as the RNG input or publish `auctionSaleDay`; add a bounded listing lifetime and a night withdrawal pass.

## F-03 — Medium — failed listings invisible

- **Evidence:** `buildSalesObservationSlices` filters `(listing) => listing.status === 'open'` (`observe-views.ts:483`), so `not_sold` and `relisted` listings never reach `sales.auctions`; `machinery-auction.ts:138-147` returns `NEEDS_RELIST` only to the direct caller.
- **Effect:** an agent that fails a reserve gets no durable observation cue to relist, risking dead auction state.
- **Fix:** project failed/relisted listings with `realisedPriceCents`, `enablingTool:'relist_machine_auction'` and a `NEEDS_RELIST` alert.

## F-04 — Medium — basis/standing reconciliation gaps

- **Evidence:** settlement hammer book is `fullConditionValueCents` (`machinery-auction.ts:179`) but accounting book is `machineBookValueCents` (`:226-229`), producing a reported loss that does not match `bookCents − proceedsCents`. NAV machinery is `resaleValueCents` (`scoring.ts:384-386`), so the score drop is smaller. Proceeds are immediate cash (`:232-241`) with no `directStandingDelta` or collection schedule. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** the agent cannot reconcile reported loss to score change, and buyer standing is structurally unmeasurable in this channel.
- **Fix:** return `navDeltaCents` and label both book bases; route a state-derived standing delta or document auctions as cash-only.

## F-05 — Low — binding/covenant gaps

- **Evidence:** `list_machine_auction` checks `boundMachineIds` (`machinery-auction.ts:51-53`) but `settle_machine_auction` does not; `lienSaleGuard` (`:158-173`) is a documented no-op until a pledge writer exists (`lender.ts:482-496`); `MACHINE_IN_USE` data is `{machineId}` only (`:52`).
- **Effect:** a machine bound after listing could settle; the covenant guard provides no real protection; the rejection teaches no recovery step.
- **Fix:** re-check binding at settle, echo the blocking work order and enabling tool, and document or wire the lien seam.

## F-06 — Medium — artifact lacks reserve-failure evidence; prose drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` `machinery_resale_auction` has `profitCents:-363522`, `ledgerBalanced:true` and no reserve argument (`src/farmbench/runner/scripted.ts:1143-1152`); no `not_sold`/relist code appears. `README.md:3` and `lat.md/validity-evidence.md:11` quote figures differing from the JSON's −470,673 / +883,993 / +1,511,275¢.
- **Effect:** no committed season-level evidence for the reserve/relist half of the lens or for a profitable auction.
- **Fix:** add a `machinery_auction_relist` mechanic scenario with a doomed reserve, fee charge and final sale; reconcile prose.

## F-07 — Info (verified working, no fix required)

- All three auction tools are registered once and phase-safe (`machinery-auction.ts:25-428`; `machineryToolEntries` at `registry/machinery.ts:634`; `TOOL_REGISTRY` at `registry.ts:166`).
- `auctionRealisedGrossCents` (book × condition × hours × age × seeded noise), `auctionMeetsReserve`, `auctionHammerWithReserve` and `auctionSettlement` all have live production callers (`machinery.ts:1181-1305`; `machinery-auction.ts:179-224`).
- Failed reserve is explicit and blocks cash (`machinery-auction.ts:199-221`); repeat settle is `NEEDS_RELIST` (`:138-147`).
- Relist fee is engine-derived and charged through a balanced posting (`machinery.ts:1096`; `machinery-auction.ts:381-413`).
- Settlement posts real cash/equipment/gain/loss and removes the machine (`machinery-auction.ts:224-295`); caller prices are not expressible in any auction tool schema.
- `MACHINE_IN_USE` blocks listing (`machinery-auction.ts:51-53`); 1460-tick clock intact ([[lat.md/simulation#Phase clock]]).

## F-08 — Info — fixed-seed probe unreproducible here

- **Evidence:** one `--seed 1` probe was attempted via `node_modules/.bin/bun`. `bun --version` succeeded, but `bun run farmbench run --seed 1` and inline `createRun`/`invokeTool` imports failed repeatedly with `Input/output error` on the bun executable and `src/**`. No runtime result was observed.
- **Effect:** no runtime evidence is claimed; all findings stand on source-verified caller chains plus the committed artifact. This is an infrastructure fault, not a source defect.
- **Fix:** re-run the probe on a stable filesystem and compare the final hash to `docs/reference/scripted-year-baseline.json`; no source change is warranted.

## Resolved since v1

- **Auction helpers were pure/dead** (v1 suspicion) — resolved: `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionSettlement` and `AUCTION_RELIST_COST_CENTS` all have live settlement callers (`machinery-auction.ts:179-224,381-413`; `machinery.ts:1181-1305`).
- **No auction observation** (v1 F-02) partially fixed: `SalesObservation.auctions` exists (`observe.ts:657-668`; `observe-views.ts:482-519`) though seed/basis are wrong (F-01) and failed listings are omitted (F-03).
- **Condition double-counted at auction** (v1 F-04 for machinery) fixed: settlement passes `fullConditionValueCents(machine)` as book (`machinery-auction.ts:179`), so condition is applied once in `auctionRealisedGrossCents` (`machinery.ts:1210`).
- **Caller-controlled auction fees** (v3 finding) fixed: relist fee is the engine constant `AUCTION_RELIST_COST_CENTS` (`machinery.ts:1096`; `machinery-auction.ts:381-405`), with no caller fee key in any tool schema.
- **No season-level auction evidence** (v1 F-03) fixed: `machinery_resale_auction` is published in `docs/reference/scripted-year-baseline.json` (`scripted.ts:1139-1155`), though it lacks reserve failure (F-06).

## Recommended fix order

1. **F-01** — make the observed hammer authoritative (same seed and basis as settlement) and add `get_auction_quote`; this is the main blocker to the persona's reserve workflow.
2. **F-02, F-03** — pin the hammer to listing day, add listing expiry and surface failed listings for relist.
3. **F-04** — return `navDeltaCents` and reconcile the two book bases; decide the standing question.
4. **F-05** — re-check work-order binding at settle and clarify the lien seam.
5. **F-06** — publish a reserve-failure/relist scenario and reconcile baseline prose.
6. **F-07** — preserve the verified live auction chain and anti-mint schemas; rerun the probe on stable storage.
