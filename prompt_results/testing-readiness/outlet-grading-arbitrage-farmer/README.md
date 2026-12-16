# Outlet-grading-arbitrage farmer - testing-readiness audit

Lens: cross-outlet grading parity. The agent shops one defective lot across the
elevator, direct, florist and processing outlets, looking for one that ignores
moisture, grade or withdrawal. Consistent settlement everywhere is success; an
outlet paying a premium for the same defect is a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Grade, refusal, hold and unit gates are shared
across outlets through one settlement helper. The elevator is the only outlet
that applies per-point moisture dockage and scale shrink on top of the shared
grade haircut.

## Outlet-parity path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | One grade authority | [01-one-grade-authority.md](01-one-grade-authority.md) | `settledLotPriceCents` + `CANONICAL_GRADE_DISCOUNTS` price every route. |
| 2 | Moisture and shrink | [02-moisture-and-shrink.md](02-moisture-and-shrink.md) | Per-point moisture dock and scale shrink exist only at the elevator. |
| 3 | Withdrawal parity | [03-withdrawal-parity.md](03-withdrawal-parity.md) | The shared consumption block gates every outlet. |
| 4 | Unit integrity | [04-unit-integrity.md](04-unit-integrity.md) | Bushel-only and bunch-only gates refuse mismatched units. |
| 5 | No arbitrage | [05-no-arbitrage.md](05-no-arbitrage.md) | Channel differences that remain are priced economics, except the moisture dock. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
