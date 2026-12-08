# Output-feeds-enterprise farmer audit

Lens: one enterprise's output is minted once, consumed once and settled. This
audits the value-added, specialty post-harvest, digestate and field-to-energy
paths, plus inventory consumption, against the public tool surface and a
365-day season.

## Overall verdict

**Fully functional (source-verified; runtime not re-probed).** Every stage in
the loop has a registered tool, a live engine caller and persisted state that is
read back by observations and sale gates. No mint-twice, no phantom
zero-quantity lot and no uncapped over-consumption was found in the source.
Two Low observability gaps remain (see findings).

Enhancement pass: `Fully functional (source-verified; runtime not re-probed)`
-> `Fully functional with minor accounting and observability gaps
(source-verified; runtime not re-probed)`. Counts: 2 confirmed / 1 corrected /
0 invalidated / 1 new. The digestate double-expense finding is confirmed in
mechanism but downgraded Medium -> Low: the production leg is offset by a
matching other_income credit, so NAV and net income are unchanged (gross-up
only), and its proposed fix would have over-stated the inventory asset. One new
Low post-harvest trim-loss ledger drift was added (NEW-01).

Technical result: the loop is wired end to end. Economic result: processing
capitalises the source lot value plus posted labour/energy into the finished
lot; digestate and energy post real ledger legs. The audit could not execute a
dispatcher probe, so dispatcher-level success is not claimed.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-value-added-processing.md](stage-2-value-added-processing.md)
- [stage-3-specialty-postharvest.md](stage-3-specialty-postharvest.md)
- [stage-4-diversified-sinks.md](stage-4-diversified-sinks.md)
- [stage-5-inventory-consumption.md](stage-5-inventory-consumption.md)
- [stage-6-no-double-mint.md](stage-6-no-double-mint.md)
- [stage-7-zero-quantity-residue.md](stage-7-zero-quantity-residue.md)
- [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime marked **not re-probed**.
