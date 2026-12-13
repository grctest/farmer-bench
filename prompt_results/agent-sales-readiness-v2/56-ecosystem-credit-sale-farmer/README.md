# Ecosystem-credit-sale farmer audit (prompt 56)

Narrow lens: evidence-gated credit verification, payment, clawback and expiry, with a manual and an automatic settlement path, and NAV visibility.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime is *not re-probed*. Findings cite file/symbol pairs and live-caller chains.

## Verdict

**Works with one high finding.** Enrolment charges the registry fee, verification is evidence-gated against a real field and filed operations, the manual and automatic paths both post cash and dedupe, expiry settles or retires records, and verified credits are a real NAV bucket (`ecosystemCredits`, `scoring.ts:227`). The high finding is clawback: `ecosystemPermanenceClawback` has no live caller that posts cash or moves standing; it is only previewed.

Severity counts: **1 high, 2 medium, 3 low** (plus 1 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Evidence gate | [stage-02-evidence-gate.md](stage-02-evidence-gate.md) |
| 3 Payment | [stage-03-payment.md](stage-03-payment.md) |
| 4 Two paths | [stage-04-two-paths.md](stage-04-two-paths.md) |
| 5 Clawback | [stage-05-clawback.md](stage-05-clawback.md) |
| 6 Expiry | [stage-06-expiry.md](stage-06-expiry.md) |
| 7 NAV visibility | [stage-07-nav-visibility.md](stage-07-nav-visibility.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/environmental-systems.md` (manure/valorization and evidence seams), `lat.md/community-welfare.md`, `lat.md/scoring.md`. Source roots: `src/farmbench/engine/ecosystem-markets.ts`, `src/farmbench/engine/financial-lifecycle.ts`, `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/compliance.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/engine/observe-views.ts`.
