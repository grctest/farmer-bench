# Ecosystem program `eco-water-quality` — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the catalog row is the live authority for practice, crops, fee, term, price and unit; enrollment/verification/payment/clawback are wired to state. Residuals: no eco acre-year stacking gate, no per-field/season dedupe, and the documented `soil_test` evidence is not backed by a soil-test record. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; catalog `provenance` is `estimate/low`. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (owned eligible field with a filed `plant` operation, no ecosystem records), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

- Catalog row `eco-water-quality`: practice `nutrient_management`, crops corn/soybean/winter_wheat/oats, `measurement: soil_test`, `verification: registry`, 3-year contract and permanence, 250¢/acre registry fee, 900¢/credit, unit `lb-N-reduced` (`catalog/data/ecosystem-markets/programs.json`).
- `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) compares the row's practice and crop; `ecosystemEnrollmentRecord` throws on mismatch (`:137-141`).
- `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:336-388`) is live from `advanced-systems.ts:1713`; `settle_ecosystem_credits` (`advanced-systems.ts:1749-1829`) pays the catalog price; `cancel_ecosystem_enrollment` (`programs.ts:905-1015`) posts the permanence clawback.
- `programStackingConflict`/`programStackingAllowed` (`engine/programs.ts:74-111`) know only eqip/crp/arc/plc and have **no** ecosystem caller.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| EW-01 | High | No acre-year stacking gate: carbon/biodiversity credits can overlap a water-quality claim on the same field-year |
| EW-02 | Medium | No one-enrollment-per-field/season dedupe; second enrollment charges a second fee |
| EW-03 | Medium | `measurement: soil_test` is catalog metadata only; verification reads a generic `plant` operations-log action, not a soil-test record |
| EW-04 | Medium | Season contract (1 year) keeps catalog 3-year permanence, so a season cancellation claws back 2× a settled credit |

## Now-fixed (prior claims that no longer reproduce)

- “caller label can substitute for the catalog row” — **resolved**: practice/crop enforced in `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:137-141`), caught as `VALIDATION_ERROR` by both enrollment tools.
- “hand-built `practiceVerified`/`loggedActions` flags pass verification” — **resolved**: `verifyEcosystemCreditsFromState` checks state operations log (`ecosystem-markets.ts:174-200,349-370`); verify tool schema has no such flag (`advanced-systems.ts:1676-1687`).
- “caller price controls the credit payment” — **resolved**: `settle_ecosystem_credits` derives from catalog price (`advanced-systems.ts:1783-1786`).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | PASS |
| 2 | [stage-02-eligibility.md](stage-02-eligibility.md) | PASS |
| 3 | [stage-03-enrollment.md](stage-03-enrollment.md) | PARTIAL (EW-02, EW-04) |
| 4 | [stage-04-evidence-authority.md](stage-04-evidence-authority.md) | PARTIAL (EW-03) |
| 5 | [stage-05-payment-permanence-stacking.md](stage-05-payment-permanence-stacking.md) | PARTIAL (EW-01, EW-04) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Acre-year stacking/dedupe/term and evidence-authority gaps remain; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 4 finding group(s): EW-01; EW-02; EW-03; EW-04.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
