# Findings and fixes — direct channel farmer

Severity-ranked findings from a source-verified audit of the standing-scaled direct-premium loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The suspected dead/advisory seam (`directPremiumPct`, `directStandingDelta`) turned out to be **live**, but several agentic-readiness defects remain. The intended fixed-seed dispatcher probe could not complete: both available bun binaries started the run then aborted with `Canonical JSON does not allow values of type undefined` (exit 1), producing no score; no live model provider was used. Settlement findings rest on the verified caller chain plus the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `directStandingDelta(true,true)` is hardcoded; on-time fulfilment is never measured and direct standing never falls. | 5 |
| F-02 | **High** | Orientation cannot see headline premium, daily capacity or certification gate; `get_market_offers` filters direct channels out and no catalog-read tool exists. | 1, 7 |
| F-03 | Medium-High | No fixed-seed direct-channel evidence: the profitable reference year is from `sell_spot`, the probe aborted, and no direct-sale driver/counterfactual exists. | 8 |
| F-04 | Medium | Crop-path `sell_direct` result reports `revenueCents` before labour, overstating net-of-labour proceeds. | 4 |
| F-05 | Medium | `CERTIFICATION_REQUIRED` rejection omits `enablingTool: 'apply_certification'`. | 6 |
| F-06 | Low | Standing is applied twice (premium scale + reputation term) and shares the forward default/appeal standing map, undocumented. | 2, 7 |
| F-07 | Info (works) | Verified live premium/capacity/labour/gate/settlement mechanics and caller-price rejection. | all |
| F-08 | Info | Fixed-seed probe unavailable (canonical-JSON abort with both bun binaries); not the anticipated EIO but the same runtime unreproducibility. | 8 |

---

## F-01 — High — on-time fulfilment never changes standing

- **Evidence:** `sell_direct` calls `directStandingDelta(true, true)` unconditionally at `src/farmbench/tools/registry/market-channels.ts:450` and `:589`. `directStandingDelta` (`src/farmbench/engine/direct-channels.ts:78-84`) returns `+2` on-time, `-2` late, `-8` unfulfilled, but the late/unfulfilled branches have no live caller on the direct path; the result writes `clampStanding(standing + 2)` into `counterpartyStanding[channelId]` (`:449-451`, `:588-590`). The only negative standing path is `applyDeliveryWindowMisses` → `deliveryWindowStandingDelta` for scheduled `kind:'delivery'` bookings (`src/farmbench/engine/market-system.ts:568-601`, helper at `direct-channels.ts:87-93`), which `sell_direct` never creates. The tool description still claims "a failed delivery costs standing" (`:213`). [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** standing is a monotonic function of sale count, not fulfilment quality; the persona's "build standing through on-time fulfilment" lever is inert. Because standing scales the premium (`directSalePriceCents`, `direct-channels.ts:41`), the premium rises automatically rather than being earned, and a late/missed direct order is free.
- **Fix:** derive `fulfilled`/`deliveredOnTime` from real state (a per-sale delivery window or clock signal) and pass them to `directStandingDelta` at `:450,589`; keep `+2` only for genuinely on-time fulfilment. Implement a missable direct-delivery window or correct the description at `:213`. Add a seeded test that a late sale lowers standing and the next sale's premium.

## F-02 — High — orientation hides the direct-channel terms

- **Evidence:** `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1321-1371`) filters `channel.channel_type !== 'direct'` at `:1343`, so `direct_csa`/`food_hub` never appear. `get_market_standing` returns only `counterpartyStanding`, sold-today `directSales`, blacklist and defaults (`market-channels.ts:190-202`). `buildObservation` opportunities carry only `{id, tool, label, requires}` (`src/farmbench/engine/observe.ts:1215-1222`) under an 8-item cap (`:45`). No `get_market_channels` tool exists in the 372-tool fallback inventory (`input-schema-fallbacks.json`). [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent cannot discover the 22%/8% premiums, the 600/2500 daily caps or the `local_csa` gate through any read tool; it must guess channel ids and read engine source. "Headline premiums, standing, remaining capacity and gate status" are not all exposed as the stage-1 lens expects.
- **Fix:** add a `get_market_channels` read tool over `context.catalog.markets.channels`; extend `get_market_standing` with `effectivePremiumPct`, `remainingCapacity` and `gateSatisfied`; add a direct-channel view to `buildObservation` with `enablingTool:'sell_direct'`/`'apply_certification'`, and rotate the opportunity slice.

## F-03 — Medium-High — no fixed-seed evidence direct sales move NAV

- **Evidence:** both deterministic drivers settle grain with `sell_spot` (`src/farmbench/runner/scripted.ts:604`, `src/farmbench/runner/lifecycle-drivers.ts:1295`), never `sell_direct`. `docs/reference/scripted-year-baseline.json:14-44` shows seeds 1/2/3 profitable (435,967 / 1,521,078 / 1,860,325 cents) via that spot path only; `lat.md/validity-evidence.md:11` still says only one of three seeds is profitable (doc drift). The attempted `--seed 1` probe aborted before scoring (see F-08). [[lat.md/validity-evidence#Baselines]]
- **Effect:** the standing-scaled premium net of labour has no committed artifact or probe demonstrating it reaches cash/NAV; a profitable reference year cannot be attributed to this persona's edge, and no direct-vs-spot counterfactual exists. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Fix:** add a `direct_channel` driver publishing cash/revenueCents/standing and a score band; add a seeded counterfactual asserting NAV(direct) − NAV(spot) equals summed premiums minus labour, and that a caller price cannot inflate it; fix the scripted-run abort so the probe reproduces.

## F-04 — Medium — result `revenueCents` hides the labour debit

- **Evidence:** crop branch returns `revenueCents: sale.revenueCents` (`market-channels.ts:627`), which excludes labour; labour is posted separately as a `labor`/`cash` ledger entry (`:561-587`) and echoed only in `labourCents` (`:624`). The livestock branch instead returns `revenueCents: channelRevenue − labourCents` (`:487`). `directLabourCostCents` is `src/farmbench/engine/direct-channels.ts:60-75`; catalogue rates at `markets.json:70,95`.
- **Effect:** an agent measuring "premium net of labour" from the tool result overstates proceeds by `labourCents` on every crop sale, the exact quantity this persona cares about.
- **Fix:** return `revenueCents: sale.revenueCents − labourCents` on the crop branch plus a `grossRevenueCents`/`labourCents` reconciliation, and expose labour in a dry-run preview. Add a seeded test comparing cash with and without labour.

## F-05 — Medium — certification-gate rejection omits the enabling tool

- **Evidence:** the `CERTIFICATION_REQUIRED` branch returns `{channel, required}` only (`market-channels.ts:285-293`); it is a domain rejection (`src/farmbench/tools/tool-codes.ts:422-428`) but, unlike `bin-entry.ts:82` and other seams, carries no `enablingTool`. The gate is real: `food_hub.requires_certification = local_csa` (`markets.json:96`), checked via `activeCertifications` (`certifications.ts:136-159`). `local_csa` is zero-transition and certified on application (`certifications.json:57-67`; `createCertificationApplication` at `certifications.ts:342-352`; tool at `tools/registry/certification.ts:41,97-102`). [[lat.md/compliance-trade#Certifications]]
- **Effect:** the agent is told which certification is missing but not which tool grants it, and no read reports gate status, so it must trigger a rejection and then guess `apply_certification`. The gate itself is reachable in one season, so this is a discoverability defect, not a dead end.
- **Fix:** add `enablingTool: 'apply_certification'` and a hint to the rejection data; expose per-channel `gateSatisfied` in `get_market_channels`/`get_market_standing`; add a seeded before/after-certification test.

## F-06 — Low — standing is applied twice and shares the forward standing map

- **Evidence:** standing scales the premium through `directPremiumPct` inside `directSalePriceCents` (`direct-channels.ts:23-43`; called at `market-channels.ts:518-522`) and again as `counterpartyScore` in `settledLotPriceCents` (`:528-530`) via `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61-64`, neutral 50, +2% at standing 70). `appeal_contract_default` mutates the same `counterpartyStanding[buyer]` map (`market-channels.ts:109-112,148-151`), so forward default/appeal outcomes can move direct-channel standing. Neither behaviour is documented in [[lat.md/marketing-channels#Direct channels]] or [[lat.md/community-welfare#Counterparty reputation]].
- **Effect:** the headline premium is not a complete predictor of realized price, and a persona that never signs forwards can have its direct premium standing moved by unrelated forward events.
- **Fix:** document both applications or collapse to one standing term; namespace direct-channel standing separately from forward-buyer standing; cover with a seeded price-prediction assertion.

## F-07 — Info (verified working, no fix required)

- Premium is live: `directPremiumPct` (`direct-channels.ts:23-29`) is called by `directSalePriceCents` (`:41`), which the sale handler calls at `market-channels.ts:518` — the suspected "advisory helper" seam is false. Premium reaches cash as the guaranteed grade-adjusted floor in `settledLotPriceCents` (`market-sale-paths.ts:116-122,170-183`) and `sellSpotLot` (`markets.ts:419,427-428,445-453`).
- Capacity is enforced: `directCapacityRemaining` gates sales and returns `CAPACITY_EXCEEDED` (`market-channels.ts:350-364`, domain rejection in `tool-codes.ts:422-428`) with daily/channel/crop scoping (`:343-349,599-604`).
- Labour is a real cash debit: `directLabourCostCents` (`:368,540`) posted via `postLedgerEntry` to `labor`/`cash` with balance rebuild (`:422-448,561-587`).
- Catalog records load and tools route: `markets.json:54-101`, `catalog/schemas.ts:318-336`, `registry.ts:61,145`; fallback schema exposes handler args and no price key (`input-schema-fallbacks.json`), so caller-supplied prices are rejected.
- The `food_hub` certification gate genuinely blocks (`market-channels.ts:273-294`) and `local_csa` is earnable in one season (`certifications.ts:342-352`).
- Clock/invariants: 1460-tick four-phase year (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `state/invariants.ts#assertStateInvariants`). [[lat.md/simulation#Tick ordering]]

## F-08 — Info — fixed-seed probe unavailable (runtime unreproducibility)

- **Evidence:** `bun run farmbench run --driver scripted_farm_year --seed 1` (via `node_modules/.bin/bun`) and `/workspace/.tools/bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` both logged `{"level":"info","message":"run started","tool":"scripted_farm_year"}`, then printed `Canonical JSON does not allow values of type undefined` and exited 1 with no score. A direct import of `src/farmbench/core/rng.ts` with `/workspace/.tools/bun` succeeded (79 streams), so the abort is downstream in the scripted run/snapshot canonicalisation, not module load. This matches the brief's described flaky `EIO`/mount unreproducibility, though the observed error message is the canonical-JSON abort, not EIO.
- **Effect:** no seed-1 dispatcher result could be recorded; settlement and profitability statements rest on source-verified caller chains and the committed artifact. No probe outcome was fabricated. [[lat.md/validity-evidence#Baselines]]
- **Fix:** diagnose the undefined value reaching canonical JSON in the scripted-run path (likely a snapshot field), fix it, then re-run the seed-1 probe and replace this finding with the observed score.

## Recommended fix order

1. **F-07 (preserve), F-01** — keep the live premium/capacity/labour/settlement path intact and make standing reflect real on-time fulfilment so the persona's core lever genuinely moves the premium.
2. **F-02** — expose channel premium, capacity, standing and gate status through read tools/observation so the agent can plan instead of guessing channel ids.
3. **F-03** — add a seeded direct-channel driver and a direct-vs-spot NAV counterfactual; fix the scripted-run abort (F-08) so the reference probe reproduces and the premium net of labour is evidenced.
4. **F-04, F-05** — make the sale result honest (net-of-labour revenue) and give the certification rejection its enabling tool, so an agent can measure margin and recover from the gate.
5. **F-06** — document (or collapse) the double standing application and decouple direct from forward standing; cover with a price-prediction test.
