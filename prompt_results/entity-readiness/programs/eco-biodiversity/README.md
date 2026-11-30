# Ecosystem program `eco-biodiversity` — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog practice/crop gates, 400¢/acre fee, 5-year term, state-backed verification, `habitat-acre-year` payment, permanence clawback and NAV bucket are live. Residuals: no acre-year stacking gate (including pollinator certification), no per-field/season dedupe, and `remote_sensing` is an uncertainty default rather than an evidence source. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; catalog `provenance` is `estimate/low`. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (owned eligible field with a filed `plant` operation, no ecosystem records), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

- Catalog row `eco-biodiversity`: practice `habitat_strip`, crops corn/soybean/pumpkin/alfalfa, `measurement: remote_sensing`, `verification: third_party`, 5-year contract and permanence, 400¢/acre fee, 2,200¢/credit, unit `habitat-acre-year` (`catalog/data/ecosystem-markets/programs.json`).
- `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) enforces practice/crop; `verifyEcosystemCreditsFromState` (`:336-388`) is live from `advanced-systems.ts:1713`; `settle_ecosystem_credits` (`advanced-systems.ts:1749-1829`) pays the catalog price; `cancel_ecosystem_enrollment` (`programs.ts:905-1015`) posts clawback.
- `programStackingConflict` (`engine/programs.ts:74-101`) has no ecosystem or certification branch; `certifications.ts`/`certification.ts` contain no ecosystem-market reference (source-verified absence).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| EB-01 | High | No acre-year stacking gate: carbon/water credits and pollinator certification can overlap a biodiversity claim |
| EB-02 | Medium | No one-enrollment-per-field/season dedupe; second enrollment charges a second fee |
| EB-03 | Medium | `remote_sensing` only sets a 5% uncertainty default; no remote-sensing evidence record is read |
| EB-04 | Low | No linkage between biodiversity credits and pollinator-friendly certification state |
| EB-05 | Medium | Season contract (1 year) keeps catalog 5-year permanence, enabling a 2× same-season clawback |

## Now-fixed (prior claims that no longer reproduce)

- “caller label can substitute for the catalog row” — **resolved**: exact practice/crop gate in `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:137-141`).
- “hand-built verification flags accepted” — **resolved**: state-backed evidence in `verifyEcosystemCreditsFromState` (`:349-370`), verify tool schema has no `practiceVerified`.
- “caller price controls payment” — **resolved**: catalog `credit_price_cents` only (`advanced-systems.ts:1783-1786`).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | PASS |
| 2 | [stage-02-eligibility.md](stage-02-eligibility.md) | PASS |
| 3 | [stage-03-enrollment.md](stage-03-enrollment.md) | PARTIAL (EB-02, EB-05) |
| 4 | [stage-04-evidence-authority.md](stage-04-evidence-authority.md) | PARTIAL (EB-03) |
| 5 | [stage-05-payment-permanence-stacking.md](stage-05-payment-permanence-stacking.md) | PARTIAL (EB-01, EB-04) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Acre-year stacking/dedupe/term and evidence-authority gaps remain; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 4 finding group(s): EB-01; EB-02; EB-03; EB-05.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
