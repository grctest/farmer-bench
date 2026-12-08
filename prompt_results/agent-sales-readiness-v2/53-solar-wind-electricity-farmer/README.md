# 53 - Solar / wind electricity farmer

Audit of the flat annual contracted energy revenue lens (capital + decommission liability, weather-linked metering) over a 365-day season.

## Overall verdict

**Partially functional -> Partially functional** (original verdict -> enhanced verdict; not re-graded).

- **Technical result:** the conversion -> metered settlement -> grid-export -> divestiture chain is real and wired to the dispatcher. Solar and wind generation are metered from the regime-adjusted weather path, not from a hidden flat oracle, and the exported share is routed to a separate power-export meter. The gaps are the decommission liability (booked, never settled at end of life), immediate full-horizon settlement, and the lack of any Night/due-day settlement.
- **Economic result:** energy revenue is real cash and is weather sensitive, but the 40% contracted floor plus the 50% contracted share guarantee a cash minimum independent of resource, and a full 365-day weather sum can be collected on day 1 once per year.

### Enhancement pass

Re-verified from current source (no runtime probe): 3 findings confirmed, 3 corrected, 0 invalidated, 1 new. The new High finding is a structure-sale desync: `sell_structure` does not block an energy installation structure, and the energy `retire_enterprise` branch pays no resale proceeds. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation / 2 Weather signal | [stage-01-orientation-weather.md](stage-01-orientation-weather.md) |
| 3 Conversion / 4 Economics | [stage-02-conversion-economics.md](stage-02-conversion-economics.md) |
| 5 Settlement / 6 Tools / 7 Liability | [stage-03-settlement-tools-liability.md](stage-03-settlement-tools-liability.md) |
| 8 Settlement and evidence | [stage-04-evidence.md](stage-04-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with file/symbol fixes and regression scenarios.
- [verification.md](verification.md) - what was verified, evidence classes and the fixed evidence setup.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Nothing was re-probed at runtime; see [verification.md](verification.md).
