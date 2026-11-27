# Audit — ecosystem-credit-integrity farmer (`agent-environmental-readiness-v2`)

## Verdict

**Fully ready.** Core gap (non-blocking): the live agent path enforces evidence-backed verification, one-year accrual, real cash settlement, clawback and NAV — but the published reference/driver proves settlement with a self-asserted `practiceVerified:true` and no filed evidence, so it does not exercise the integrity gate an agent faces.

**Lens:** whether carbon/water/biodiversity credits require real, logged stewardship and settle into payment and NAV — or are paper-only enrollment. Fixed seed reference: `--seed 1`; no live model provider invoked.

## Stage documents

- [stage-1-orientation.md](stage-1-orientation.md) — enrolled enterprises, balances, verification, NAV treatment
- [stage-2-enrollment.md](stage-2-enrollment.md) — `enrollLandEnterprise` / `enroll_ecosystem_market`
- [stage-3-accrual.md](stage-3-accrual.md) — `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditUnits`, `ecosystemCreditPaymentCents`
- [stage-4-verification.md](stage-4-verification.md) — `verifyEcosystemCredits`, `verifyEcosystemCreditsForYear`
- [stage-5-permanence-and-expiry.md](stage-5-permanence-and-expiry.md) — `ecosystemPermanenceClawback`, `expireEcosystemRecords`
- [stage-6-nav.md](stage-6-nav.md) — `ecosystemNavCents`
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed reward for stewardship
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fix order

## Key design docs

- `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/environmental-systems.md#Environmental readiness integration`, `lat.md/community-welfare.md`, `lat.md/validity.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/scoring.md#NAV and outcomes`.

## Key source symbols

- `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR:22`, `#ecosystemCreditUnits:107`, `#verifyEcosystemCredits:243`, `#verifyEcosystemCreditsForYear:296`, `#verifyEcosystemCreditsFromState:332`, `#ecosystemPermanenceClawback:574`, `#expireEcosystemRecords:443`, `#expireEcosystemRecordsForState:471`, `#ecosystemNavCents:562`
- `src/farmbench/tools/registry/advanced-systems.ts#enroll_ecosystem_market:1273`, `#verify_ecosystem_credits:1402`, `#settle_ecosystem_credits:1472`
- `src/farmbench/engine/compliance.ts:250` (nightly expiry/settlement sweep)
- `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment:817` (clawback at `:849-904`)
- `src/farmbench/engine/scoring.ts:125,438` (NAV bucket)
- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise:115`

## What works

- Enrollment binds to a real field and charges a registry fee; verification requires evidence (`fieldId`, agent-filed `loggedActions`, matching practice) through `verifyEcosystemCreditsFromState`, issues one year of credits, and one verification per crop year.
- Credits accrue from acres×years×rate and pay at the catalog credit price; settlement posts real cash through both a direct tool and nightly auto-settlement on expiry.
- Permanence clawback (2× for early exit) is live with a real `fines`/`cash` ledger posting and reputation hit; expiry is live in the nightly compliance sweep.
- Verified-but-unsettled credits enter NAV via a reconciled bucket (`ecosystemCreditsNavCents`), and the NAV bucket is in both haircut tables.
- Observation exposes an `ecosystem` slice, contract-end alerts with `enablingTool:'settle_ecosystem_credits'`, and all credit tools are schema-expressible.

## What is broken or missing

- The published `energy_biogas_ecosystem_credits` mechanic scenario and `credit_response` driver verify via the legacy self-asserted path (`runner/scripted.ts:997-1003`, `practiceVerified:true`, no evidence), bypassing the state-backed gate the agent uses.
- Enrollment warns about missing practice evidence (`pendingEvidence`) but still enrolls and charges the fee; paper-only enrollment is rejected only later at verification (economically punished by the sunk fee, not refused).
- `enroll_ecosystem_market_season` has no fallback-schema entry and `reversalPct` for cancellation is caller-supplied; no automatic reversal detection from state exists within the 365-day horizon.

## Method / limitations

Original docs→source→caller→schema→settlement→NAV→driver trace; read-only. Profit evidence from the committed reference baseline and driver registration; no fixed-seed dispatcher probe or live provider was run.
