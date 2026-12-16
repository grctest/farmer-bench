# Stale observation - agent-readiness audit

Lens: the agent can distinguish fresh from stale readings before acting.
Persona: an AI agent on a fixed-seed (`--seed 1`) season buys imagery, reads the
observation, and checks that a reading is flagged stale only after its valid
date, that the flag names the refresh/apply tool, and that sensor noise reaches
an installed sensor's confidence.

**Verdict: READY-WITH-GAPS.** Dating is a single inclusive 365-day algebra used by every artifact, imagery alerts fire before expiry (not only after) and name `order_imagery`, and sensor noise multiplies live in the info tool. Gaps: the alert names only the refresh tool, not the prescription tool, and there is no test pinning the boundary.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | `order_imagery`/`apply_imagery_prescription` registered. |
| 2 | Date arithmetic | [02-date-arithmetic.md](02-date-arithmetic.md) | Inclusive expiry, year wrap. |
| 3 | Reading validity | [03-reading-validity.md](03-reading-validity.md) | `validUntilDay` from order date + revisit. |
| 4 | Stale alert timing | [04-stale-alert-timing.md](04-stale-alert-timing.md) | Warns at <= 2 days, stale after. |
| 5 | Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | Names `order_imagery` only. |
| 6 | Sensor noise | [06-sensor-noise.md](06-sensor-noise.md) | Live multiplier with 0.15 floor. |
| 7 | Action | [07-action.md](07-action.md) | Prescription refuses stale order. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No boundary test committed. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
