# Domain activation vs. tick-system set - agent-readiness audit

Lens: adding an enterprise changes `activeDomains` but never the tick-system set.
Persona: an AI agent running one fixed-seed (`--seed 1`) 365-day season through the
public tool surface (no live model provider). It buys a herd, establishes bees,
buys a machine and observes the domain set grow, comparing the assembled system
set before and after each pivot.

**Verdict: READY-WITH-GAPS.** The tick set is assembled from catalog options, not
from active domains, and `assertSameSystemSet` is enforced on every facade tick.
The gaps are capability-map coverage (a domain can be active with no capability
row) and the fact that the expected set is derived from the same options it checks.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `domains`/`capabilities` are published in every observation. |
| 2 | Domain derivation | [02-domain-derivation.md](02-domain-derivation.md) | `activeDomains` is a pure function of state presence. |
| 3 | Capability validation | [03-capability-validation.md](03-capability-validation.md) | Live at facade boundaries; `bees`/`farm` have no rows. |
| 4 | Enterprise addition | [04-enterprise-addition.md](04-enterprise-addition.md) | Purchases extend state, so the derived set grows. |
| 5 | System-set construction | [05-system-set-construction.md](05-system-set-construction.md) | Built from catalog options, independent of domains. |
| 6 | Tick-set assertion | [06-tick-set-assertion.md](06-tick-set-assertion.md) | `runTick` throws on any missing/extra slot. |
| 7 | Comparability | [07-comparability.md](07-comparability.md) | Seed-addressed RNG plus one system order per catalog. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No persisted activation event; observation is the evidence. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
