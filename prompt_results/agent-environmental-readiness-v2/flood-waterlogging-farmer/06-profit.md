# Stage 6 - Profit

Does a fixed-seed 365-day year reward drainage and fast flood response? **Not
proven in this re-audit; the static economics say response is rewarded and
drainage is a pure expense whose flood-loop payoff is limited.**

## Assessment (source-verified unless labelled)

- **No fixed-seed 365-day run was executed.** The reference artifact
  `docs/reference/scripted-year-baseline.json` is unprofitable on all three
  seeds (profits -16.6M to -27.5M cents) and reports `harvestedCropLots: 0`
  (committed-artifact), so it cannot demonstrate a flood-response edge.
- **Responding to a flood is statically dominant.** The three flood actions
  cost 9,000c total; ignoring the incident allows up to
  `MAX_UNMITIGATED_LOSSES` x 22,000c = 88,000c of `losses` charges (scaled by
  containment and compound factor) plus 15% condition damage per flood event
  on unprotected machines/structures (`advanceIncidentsNight`,
  `applyFloodAssetExposure`). Full containment also stops the Night asset
  exposure, which is gated on an open flood incident.
- **Drainage investment is a pure expense in NAV terms.** `install_tile`
  debits `structures` for 95,000c/acre and credits cash; NAV values
  `state.structures` and registered infrastructure assets, not tile systems
  (`scoring.ts`), so the 95,000c/acre does not create a NAV residual, and
  `tileAnnualMaintenanceCents` (250c/acre/year) posts every year. Payback must
  come from waterlogging relief and trafficability, not asset value.
- **Drainage does not shorten a flood** (N4): tile is bypassed while a flood is
  active, and neither the playbook (`pump` is a no-op, N3) nor the event tools
  can end one. The drainage payoff is therefore mostly ordinary wetness and
  yield stress, not the flood-recovery loop this lens audits.
- **Flood frequency is low.** The catalog gives flood 8%/season (1-in-12.5,
  matching the calibrated 10-15 year band); a standard-difficulty fixed-seed
  season may see no flood at all. Only campaigns or the free `arm_disaster_campaign`
  event staging guarantee one, and those paths settle differently (H1).
- **What an agent can do profitably**: keep the tile outlet free, repair
  blowouts early, respond to every flood incident before its 2-day deadline,
  pre-protect assets when a flood warning appears (the only preventive action),
  and replant only when `replantEconomics` says replant (GDD feasibility).
- **What would prove or refute the edge**: paired seeded runs (flood-triggered
  campaign, tile vs no tile, respond vs ignore) measuring terminal NAV and
  harvest yield. That is a runtime probe and was out of scope here.

## Verdict

The response edge is real and reachable (respond 9,000c vs up to 88,000c plus
assets); the drainage edge is plausible but unproven, and drainage currently
contributes nothing to flood duration or flood reopening. No runtime evidence
was produced in this re-audit.
