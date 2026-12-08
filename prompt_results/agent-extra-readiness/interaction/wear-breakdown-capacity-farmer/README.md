# Wear-breakdown capacity farmer audit

Lens: fleet wear, breakdown grounding, lay-up and repair delay rebind dispatch
capacity and charge finance, not just purchase count.

## Overall verdict

**Fully functional (source-verified; runtime not re-probed).** Original verdict -> enhanced verdict: Fully functional -> Fully functional (unchanged). Wear feeds the
grounding threshold, grounding removes slots through `capacityResourcesForState`,
breakdown sets `outOfService` and pauses orders with an agent-visible reason,
repair downtime withholds the slot through `readyTick`, and both the tool and
the Night pass post lay-up cost. Two Low calibration/observability notes remain.

Technical result: capacity is derived from the serviceable fleet, not a
purchase count. Economic result: wear and repair costs reach the ledger; the
audit did not test whether the magnitudes are profitable.

Enhancement pass: confirmed 2, corrected 0, invalidated 0, new 0. Both Low
findings (11-F1, 11-F2) re-verified against current source; no verdict change.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-acquisition.md](stage-2-acquisition.md)
- [stage-3-wear.md](stage-3-wear.md)
- [stage-4-breakdown-and-grounding.md](stage-4-breakdown-and-grounding.md)
- [stage-5-lay-up.md](stage-5-lay-up.md)
- [stage-6-repair-and-delay.md](stage-6-repair-and-delay.md)
- [stage-7-finance.md](stage-7-finance.md)
- [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime marked **not re-probed**.
