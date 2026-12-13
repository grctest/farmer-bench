# Gate 4 - Propagating

Real callers reach stored contents, livestock, covered machines, automation,
water, energy, neighbours and shared capacity.

## Verified propagation (source-verified)

- **Structure -> contents:** failed bin/silo raises lot spoilage (`market-system.ts`
  and storage paths consume `failedStorageSpoilageFactor`), downgrading grain.
- **Structure -> livestock:** failed barn removes head capacity; failed housing
  refuses moves.
- **Shed -> machines:** `layUpCoverActive` and `SHED_SQ_FT_PER_IMPLEMENT` gate
  covered lay-up; a lost shed exposes machines to cold/storm loss.
- **Power -> automation/irrigation/cooling/milking:** `powerAvailable` gates
  dependent systems; `POWER_LOAD_SHEDDING_MODE` sheds loads; a dairy tank cooler
  warms without power.
- **Water system -> crops/livestock:** `waterSystemStatus` and freeze state.
- **Fence -> livestock:** failed enclosure feeds predation risk.
- **Energy sites -> NAV/export:** metered export settles through
  `settlePowerExport` with a grid-up requirement.
- **Neighbours:** spills/runoff and storage explosion liability.

## Verdict

Propagation is real across structures, contents, livestock, machines, power and
water. Protected cultivation's benefit does not propagate its structure damage
(F1).
