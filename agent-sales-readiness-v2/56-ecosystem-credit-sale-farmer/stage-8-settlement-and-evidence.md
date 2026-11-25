# Stage 8 — Settlement and evidence

The audit's final question is whether a fixed-seed year shows credit value actually landing in cash/receivables/NAV/buyer standing, or whether the mechanic is cosmetic. **Cash flow is now measured by a committed scenario, but the evidence bypasses the evidence gate and never exercises auto-settlement, expiry, clawback, NAV delta or standing propagation.**

## What works

- `docs/reference/scripted-year-baseline.json` includes `mechanicScenarios[energy_biogas_ecosystem_credits]` with `core: true`, `outcome: completed`, `targetAccount: cash`, `targetValueFlowCents: 1003150`, `ledgerBalanced: true` and `toolCodes` containing `settle_ecosystem_credits: OK`. This is durable, seed-1 evidence that manual credit settlement posts real cash. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- The scenario is driven through the public dispatcher by `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1230`) with steps at `:1177-1197`; `scripts/check-reference-year.ts` rechecks published flags and hashes, and `PUBLISHED_PROFITABILITY_FLOOR_CENTS` enforces bidirectional agreement on `profitable` flags.
- Source-verified caller chains cover every section-4 symbol: `ecosystemCreditUnits` (`:107-127`) is used by both verification paths (`:261,311`); `verifyEcosystemCredits` (`:243`) by `:305`; `ecosystemCreditPaymentCents` (`:551`) by manual (`:1503`), finance (`:252`) and compliance (`:495`) settlement; `ecosystemPermanenceClawback` (`:574`) by `cancelEcosystemEnrollmentRecord` (`:415`); `expireEcosystemRecords` (`:443`) by `:477`; `ecosystemNavCents` (`:562`) by `:401` and `advanced-systems.ts:197`; `ecosystemCreditsNavCents` (`:385`) by `scoring.ts:125`. No published helper is dead.

## What is broken or missing for an AI agent

- **F-06 — the artifact fabricates a verified record.** `verifiedEcosystemState` calls `verifyEcosystemCredits` directly with `practiceVerified: true` and no evidence (`scripted.ts:978-1008`); the tool-driven evidence gate of stage 2 is untested by the artifact.
- **F-06 — only the manual arm is measured.** The scenario steps are `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue` (`:1189-1196`); there is no auto-settlement, no expiry crossing, no clawback call, no buyer-standing delta and no NAV credit-bucket delta in the recorded fields.
- **F-06 — no 365-day credit season.** The mechanic scenario's opening and terminal NAV are close (21,135,400 → 21,339,550), so it is a short probe, not a season; `runScriptedFarmYear` contains no credit enrollment/verification.
- **F-06 — published prose drifts from the artifact.** `README.md:3` and `[[lat.md/validity-evidence#Validity evidence#Baselines]]` quote seed profit −478,835 / +945,707 / +1,469,650, while the committed artifact records −470,673 / +883,993 / +1,511,275; the artifact (checked by `reference:check`) must be treated as authoritative.
- **F-01/F-04 — the agent cannot reproduce the artifact's first step through advertised schemas** (season enrollment schema omits `programId`/`practice`; observation reports a zero quote), so this evidence is not reachable by the persona it is supposed to describe.

## How to fix

1. Rebuild the scenario through dispatcher calls: `file_log_entry` → `enroll_ecosystem_market_season` → `verify_ecosystem_credits` → manual settle, and add an auto-settle arm that advances a 1-year record to term in the night hooks.
2. Extend the recorded fields with `cashDeltaCents`, `settledEcosystemIds`, `clawbackCents`, `buyerStandingBefore/After`, `creditNavCents` and a double-payment assertion (exactly one payment per record id).
3. Add a `forage`-style RFV-equivalent credit counterfactual (verified vs unverified vs evidence-failed) and regenerate the doc prose from the artifact so the published figures agree.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (`mechanicScenarios`, `mechanicBands`, `attempts`); `scripted.ts:978-1008,1177-1197,1230`; `README.md:3`; `[[lat.md/validity-evidence#Validity evidence#Baselines]]`; `ecosystem-markets.ts:107-127,243-325,385-403,443-548,551-613`; `advanced-systems.ts:190-215,1399-1548`; `scoring.ts:121-142,409-517`. No fixed-seed probe result is available (F-09).
