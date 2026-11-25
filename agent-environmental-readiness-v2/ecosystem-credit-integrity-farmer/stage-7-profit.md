# Stage 7 — Profit (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity.md#Exploits, metamorphic, and counterfactual` require a fixed-seed year to reward real stewardship over paper enrollment, with published evidence.

## Exposed / reachable / functional — fully ready (mechanically)

- Credit cash is real: `settle_ecosystem_credits` and nightly expiry settlement post `other_income` cash (`advanced-systems.ts:1510-1526`, `ecosystem-markets.ts:497-510`), which flows into profit and NAV; verified-but-unsettled credits carry a NAV bucket (stage 6).
- A dedicated scenario/driver exists: `credit-response-year` (`runner/scenario-library.ts:192-199`, `seed:'scenario-credit-response'`, `driverId:'credit_response'`) and `credit_response` in `LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts:81-228`, execution `:811-822`). The published reference includes `energy_biogas_ecosystem_credits` with seed-1 profit `+204,150` cents and a `mechanicBand` (`docs/reference/scripted-year-baseline.json`), demonstrating that credit settlement can move a seeded year profitably.
- Paper-only enrollment is punished in the live path: verification rejects records without filed operations (`ecosystem-markets.ts:345-364`), and the registry fee is charged at enrollment (`advanced-systems.ts:1354-1373`), so a paper-only agent pays and earns nothing. Clawback (2×) further punishes early exit.

## Broken / missing for an AI agent

- **The published band does not test integrity.** `verifiedEcosystemState` (`runner/scripted.ts:978-1008`) self-asserts `practiceVerified:true` with no evidence (`:997-1003`), and `credit_response` merely raises `shockFrequencyMultiplier` (`:707-712`). There is no published steward-vs-paper counterfactual proving that the live evidence gate changes profit on a fixed seed. Medium.
- Reference seed 1 of the main scripted year remains unprofitable (`-470,673`); the positive `+204,150` figure is a short mechanic scenario, not a full stewardship year.

## How to fix

Rewrite `verifiedEcosystemState` to enroll from a field the driver actually planted and verify via `verifyEcosystemCreditsFromState` with filed operations-log actions; publish a seed-locked steward-vs-paper counterfactual asserting strictly higher profit/NAV for the steward arm (and zero credits + sunk fee for the paper arm).
