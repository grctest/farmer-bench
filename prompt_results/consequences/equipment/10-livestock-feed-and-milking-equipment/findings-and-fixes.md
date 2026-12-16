# Findings and fixes - livestock feed and milking equipment

## Resolved since prior audit

None for equipment (the dairy animal audit is a different prompt folder and is
not re-asserted here).

## Open findings

### F-10-01 - Medium - Dairy bootstrap says no mixer is required, but `mix_tmr` requires one

- File/symbol: `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath`
  step 4 (`detail: 'Mix the TMR ration from purchased feed; no catalog mixer required.'`)
  versus `src/farmbench/tools/registry/inputs.ts#mix_tmr` (refuses with
  "a delivered, serviceable tmr_mixer wagon is required").
- Caller chain: agent reads the bootstrap from `manage_dairy status` -> tries
  `mix_tmr` -> refusal.
- Before/after: the disclosed path cannot be executed as written; the agent must
  discover the missing 3,500,000c purchase itself.
- Ledger/NAV: wasted rounds; no cash defect.
- Fix: update the bootstrap detail to name the tmr_mixer purchase (with lead and
  price) before step 4, or relax the mixer requirement if the intent is a hand mix.
- Regressions:
  - Negative: `mix_tmr` with no mixer -> refusal naming `buy_machine`.
  - Positive: after buying a delivered mixer, the same call mixes.

### F-10-02 - Medium - The whole milking chain is capital-gated

- File/symbol: `equipment.json` (parlor 28-day, tank 14-day, mixer 7-day leads;
  none opening) plus the opening layer herd.
- Before/after: no milking, TMR or tank consequence is reachable until a dairy
  herd and three assets are bought; the parlor lead dominates.
- Fix: disclose the joint requirement in the dairy prompt/status.
- Regressions: Negative: no parlor -> collect refused. Positive: parlor+tank
  delivered -> collect allowed.

### F-10-03 - Low - Tank cooler capacity falls with ambient temperature

- File/symbol: `dairy-operations.ts#servicedCoolerCapacityCPerTick(ambientC)`.
- Before/after: on a hot day the cooler removes fewer degrees per tick, so a
  marginal tank can cross the 4 C safe line despite a serviced unit; the dump
  share is disclosed, so this is a bounded design consequence rather than a
  silent failure.
- Fix: none required; document in the tank readout.
- Regressions: Negative: hot ambient + full tank -> temperature above 4 C and a
  dump share. Positive: serviced tank on a cool night -> below 4 C.
