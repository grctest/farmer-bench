# Ecosystem program `eco-carbon-cover` — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog practice/crop gates, one-season enrollment, state-backed verification, catalog-price settlement, permanence clawback and auto-settlement at term end are live. Residuals: no per-field/season dedupe, no cross-program acre-year stacking gate, and a short-term/permanence term mismatch. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; credit prices are catalog estimates (`provenance.confidence: low`). |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (owned field with a filed `plant` operations-log action, no ecosystem records), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

- Catalog row `eco-carbon-cover`: practice `cover_crop`, 5-year contract, 10-year permanence, 350¢/acre registry fee, 1,800¢/credit, unit `tCO2e`, `provenance: estimate/low` (`catalog/data/ecosystem-markets/programs.json`).
- `enroll_ecosystem_market` (`tools/registry/advanced-systems.ts:1538-1663`) and `enroll_ecosystem_market_season` (`tools/registry/programs.ts:773-903`) call `ecosystemEnrollmentRecord`/`ecosystemEnrollmentRecordForSeason` (`engine/ecosystem-markets.ts:134-171,287-294`), which enforce `ecosystemPracticeEligible` (`:89-100`).
- `verify_ecosystem_credits` (`advanced-systems.ts:1667-1747`) calls `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:336-388`), which requires field/operations-log evidence and rejects hand-built flags.
- `settle_ecosystem_credits` (`advanced-systems.ts:1749-1829`) pays `ecosystemCreditPaymentCents(program, creditsIssued)` (`:567-575`) with no caller price; `cancel_ecosystem_enrollment` (`programs.ts:905-1015`) posts `ecosystemPermanenceClawback` (`:590-629`).
- Night auto-settlement at contract end: `expireEcosystemRecordsForState` (`ecosystem-markets.ts:477-564`) called from `engine/compliance.ts:250`; a second guarded path exists in `engine/financial-lifecycle.ts:240-285`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| EC-01 | Medium | No one-enrollment-per-field/season dedupe; a second enrollment posts another fee and a second record id |
| EC-02 | Medium | No cross-program acre-year stacking gate; `programStackingConflict` knows only eqip/crp/arc/plc |
| EC-03 | Medium | Short-term (1-year) enrollment keeps catalog 10-year permanence, so in-season clawback can debit 2× a settled credit |

## Now-fixed (prior claims that no longer reproduce)

- “`verifyEcosystemCreditsFromState` is advisory/unwired” — **resolved**: live caller `advanced-systems.ts:1713`.
- “caller `practiceVerified`/`loggedActions` flags are accepted” — **resolved**: the verify tool schema (`advanced-systems.ts:1676-1687`) exposes no `practiceVerified`, and evidence is checked against `state.extendedSystems.operationsLog` (`ecosystem-markets.ts:174-200`).
- “caller price controls payment” — **resolved**: `settle_ecosystem_credits` derives payment from catalog `credit_price_cents` (`advanced-systems.ts:1783-1786`).
- “contract term cannot settle in 365 days” — **resolved** via `enroll_ecosystem_market_season` → `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` (`ecosystem-markets.ts:21-22,287-294`).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | PASS |
| 2 | [stage-02-enrollment.md](stage-02-enrollment.md) | PARTIAL (EC-01, EC-03) |
| 3 | [stage-03-evidence-authority.md](stage-03-evidence-authority.md) | PASS |
| 4 | [stage-04-payment.md](stage-04-payment.md) | PASS with EC-02 |
| 5 | [stage-05-clawback-nav.md](stage-05-clawback-nav.md) | PARTIAL (EC-03) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Acre-year stacking/dedupe/term and evidence-authority gaps remain; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 3 finding group(s): EC-01; EC-02; EC-03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
