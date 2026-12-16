# Certification premium — agent-readiness audit

Lens: active certification multiplies sale price while a failed audit must
remove it. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider).

**Verdict: READY.** Certification applications are exposed and persist real
state; the premium is resolved at four sale outlets from the same helper; records
are required for payment; and a seeded audit both at sale time and nightly can
suspend the claim and zero the premium for that sale. The reachable transitional
profile has zero transition years by design.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status, transition and premium channels are readable. |
| 2 | Application | [02-application.md](02-application.md) | `apply_certification` mutates persisted state. |
| 3 | Transition definition | [03-transition-definition.md](03-transition-definition.md) | One-season profile, certified immediately, record-heavy. |
| 4 | Premium helper | [04-premium-helper.md](04-premium-helper.md) | `certificationPremiumPct` feeds four sale paths. |
| 5 | Sale resolution | [05-sale-resolution.md](05-sale-resolution.md) | `resolveCertificationSale` pays via public tools. |
| 6 | Audit failure | [06-audit-failure.md](06-audit-failure.md) | Failed audit suspends and pays zero this sale. |
| 7 | Channel access | [07-channel-access.md](07-channel-access.md) | Suspension zeroes premiums across channels. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
