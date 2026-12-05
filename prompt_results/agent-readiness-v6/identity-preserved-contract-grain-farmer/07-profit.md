# Stage 7 — Profit (365-day contract year)

Horizon 365 days; seed/ruleset/scenario: **not re-probed**. Evidence: **source-verified arithmetic** + **committed-artifact** reference results. No runtime claim is made.

## What source proves (arithmetic)

- Premiums (published, `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`): ip_corn/ip_soybean 50¢/bu, malting_barley 150¢/bu (terms) and `MALTING_PREMIUM_CENTS_PER_BU=150` at settle, high_oleic/food oats 75¢, dry bean 90¢, sorghum 40¢, sunflower_oil/canola_oil 120¢ — each capped at `MAX_IP_PREMIUM_CENTS_PER_BU=500` (`market-sale-paths.ts`) and only when all identity gates pass.
- Failure economics: failed IP lot settles at commodity −40¢/bu (`FAILED_LOT_DISCOUNT_CENTS_PER_BU`, `failedLotPriceCents`) via `identityPreservedSettlementCents` — but note Stage 6: the specialty handler *refuses* identity-failed lots (`IDENTITY_GATES_FAILED`, except canola diversion), so the discount path is reachable at spot/elevator only in the sense that those outlets pay graded market without the 40¢ specialty discount (F25-03). Malting feed fallback = settled price −40¢/bu (min 1¢).
- Costs that must be covered: approved seed (`order_input` catalog price), nitrogen passes (inventory value consumed at `applyFertilizeWorkOrder`), sprayer cleanout charges (`cleanSprayer`), isolation/opportunity cost (unpriced in source), bin prep, storage shrink (Night, `createMarketSystem`), delivery/haul, saved-trait fine 50,000¢ if triggered, shortfall charge (florist only; legacy programmes `specialtyShortfallCents` = 0 without a published per-unit rate).
- Repeatability at source level: a second conforming lot under the same signed contract is allowed (`settledLotIds` accumulates; `ALREADY_SETTLED` is per-lot), and a second season can re-sign only after... note duplicate-sign returns the existing signed contract forever within a run (status never transitions to settled/cancelled in the specialty handler) — a second-year contract for the same programme cannot be created (F25-05 consequence).

## What is NOT proven

- No persona-specific 365-day run (seed, ruleset, opening scenario) is recorded in the audited docs/source for a contract-grain farm. `README.md` (**committed-artifact**) publishes the generic scripted year as unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents) and explicitly calls it not a general agent evaluation. `CHANGELOG.md` (**committed-artifact**) states no `bun test` was run in the v6 remediation wave and provenance/price calibration remains provisional.
- Premium rates are labelled provisional in source comments (e.g. canola/sunflower "estimate/low", `specialty-contracts.ts:815–818`); nutrient response magnitudes are provisional (`nutrientCalibrationHooks`).
- NAV/scoring: `computeNav`/`scoreFarmRun` (`src/farmbench/engine/scoring.ts`) contain no specialty seam (grep: no hits) — contract value enters NAV only through realized cash and lot book value; unsettled premium entitlement is invisible to scoring. Invariants (`invariants.ts` tree) likewise have no `signedSpecialtyContracts` validator (grep-verified: only worker-specialty hits).

## Verdict

- Technical support: **Partially functional** (Stages 1–6).
- Economic viability: **Not verifiable** — source arithmetic shows a real premium margin mechanism (50–150¢/bu over graded market when gates pass, −40¢/bu downside), but whether a recorded 365-day contract year clears seed+N+cleanout+isolation+storage+delivery costs cannot be established source-only, and no committed persona artifact proves it. Do not infer profit from the reference farm.
