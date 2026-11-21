# Stage 6 — Sale and profit

**Intended behavior (design).** `lat.md/marketing-channels.md#Direct channels` and `#Specialty contracts` describe premium channels that pay for standing, labour, and documentation; `lat.md/enterprise-economics#Chains and sale paths` says sale paths now resolve a lot's settled value and apply an extended grade table so premiums reach cash. `lat.md/scoring#NAV and outcomes` defines the dual-basis NAV used to judge the year.

## What works now

- **Direct/CSA sale of a graded lot — exposed, reachable, functional (G6 FIXED).** The produce arm of `sell_direct` now calls [`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`] with the lot's `valueCents`, `grade`, and the channel price (`src/farmbench/tools/registry/market-channels.ts:517-530`), then settles via `sellSpotLot` (`:541-551`). `GRADE_DISCOUNTS` covers `A/B/C` (`market-sale-paths.ts:21-36`), so grade `A` is recognized. **Seed-1 probe:** selling 600 kg of the 970 kg `*-GRADED` lot on `direct_csa` returned `OK {"priceCentsPerUnit":1385,"basePriceCentsPerUnit":1200,...,"revenueCents":831000,"nextStanding":72}` — above the market quote, with the lot quantity reduced to 370 kg. This resolves the v2 "sell_direct pays market price" finding.
- **Settlement is real cash + standing.** `sellSpotLot` consumes the specified lot id, posts the ledger entry, and `directSalePriceCents` / `directLabourCostCents` / standing deltas ([`src/farmbench/engine/direct-channels.ts`]) mutate state. The probe's standing moved 70 → 72.
- **Specialty/IP and spot paths are grade-aware.** `settledLotPriceCents` treats an explicit premium grade (grade `A`, zero discount) as a "premiumSignalled" lot and honors its settled value above the graded market quote (`market-sale-paths.ts:134-155`), while `sell_spot` also honours settled lot value. IP/malting settlement lives in [`src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`].
- **The full protected loop is now saleable.** Build structure → enable climate → plant under cover → harvest → build line → process → sell is executable on seed 1 with real mutations at every step (Stages 2–5 probes). All eight protected tools are reachable and discoverable.

## What is broken or missing now

- **No fixed-seed year pays back (G5, HIGH, still open by design).** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: -5634594`, seed 2 `-5100325`, seed 3 `-4928778` — 0/3 profitable. Structures cost per whole-field acre and enter NAV at 50 % resale (`protected-cultivation.ts:130-133,181`); the $240k greenhouse cannot be bought with $100k opening cash without debt that sinks NAV. `lat.md/validity-evidence.md#Baselines` notes no profitability floor is enforced because realized yields and fixed costs still need external calibration. This is not a tool-wiring defect.
- **Direct channel capacity throttles a full processed lot (G18, NEW, LOW).** A 970 kg graded lot exceeded `direct_csa`'s 600 kg/day cap (`CAPACITY_EXCEEDED`); full output needs multiple days/channels or the spot/elevator route. The agent gets no hint naming the alternative from the rejection.
- **The graded lot id is not returned by the processing tool (G17, NEW, MEDIUM).** Without `${lotId}-GRADED`, an agent that does not guess the naming convention cannot target the lot it just created, even though the sale path works.
- **Frost gate can still block the harvest that feeds this stage (G9).** A protected late-season harvest can return `FROST_RISK` on open-field logic (Stage 4); this is mitigated only by an explicit override.

## Exact fixes

1. **G5:** economics calibration (per-structure/covered-acre pricing, full-cost holding NAV, external fixed-cost/yield data) — do not fabricate a profitability floor. See `findings-and-fixes.md#G5`.
2. **G17 / G18:** return the graded `lotId` from `process_harvest_lot` and name alternate sale channels on `CAPACITY_EXCEEDED` (Stage 5 fixes).
3. **G9:** thread the protected frost buffer into the harvest gate (Stage 4 fix) so a covered crop can be lifted without an open-field override.
4. Once G9, G17, and G18 land, add a `greenhouse_specialty_year` lifecycle driver with a published NAV band before claiming profitability; the current reference remains reproducibility evidence, not a profitability claim.
