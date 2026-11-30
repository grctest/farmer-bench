# Crop-insurance evidence → indemnity seam — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — filed state gates the public claim path and Night posts once; the readiness authority itself trusts a stamped boolean rather than recomputing filed evidence. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: active crop policy with filed acreage, a qualifying loss and a filed proof-of-loss document; horizon 365 days / day-365 settlement. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/enterprise-economics.md`, `lat.md/information-programs.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/invariants.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/insurance-engine.ts#claimDocumentsFiledForCrop:649` (filed acreage + proof-of-loss marker), `#reportCropLossNotice:668`, `#cropClaimReadiness:730`, `#indemnityCents:228`, `#preventedPlantingClaimKey:339`, `#settleDuePreventedPlanting:348`. Public tool `tools/registry/insurance.ts:371,388,407` derives the document flag from state before stamping it. Night `engine/finance/insurance-night.ts:233,279,247` settles on day 365 after fraud and coverage-void checks. Invariant `engine/state/invariants-insurance.ts:98` guards payouts.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| CIE-01 | Medium | Readiness authority trusts `policy.claimDocumentsComplete`, a boolean stamped from a caller-supplied argument; only the public tool recomputes filed evidence |
| CIE-02 | Low | Invariant mirrors the boolean rather than recomputing filed documents |
| CIE-03 | Low | `indemnityCents` is a pure helper with caller-supplied amount inputs; Night derives them from policy state |

## Now-fixed items

Policy authority from persisted/catalog state, state-derived evidence in the filing tool, 72-hour notice + adjuster hold + coverage-void + fraud audit, one day-365 indemnity, prevented-planting per-event dedupe and NAV reconciliation all reproduce as implemented.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-policy-authority.md](stage-01-policy-authority.md) | PASS |
| 2 | [stage-02-evidence.md](stage-02-evidence.md) | PARTIAL — CIE-01 |
| 3 | [stage-03-readiness.md](stage-03-readiness.md) | PARTIAL — CIE-01/CIE-02 |
| 4 | [stage-04-payment.md](stage-04-payment.md) | PASS with CIE-03 |
| 5 | [stage-05-dedupe.md](stage-05-dedupe.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** CLN-01 remains High/OPEN and SM-03 remains open; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): CLN-01; SM-03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
