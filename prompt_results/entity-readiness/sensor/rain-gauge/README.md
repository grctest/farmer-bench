# Tipping-bucket rain gauge (`rain_gauge`) readiness audit

Entity: the `rain_gauge` row in `SENSOR_CATALOG` becomes one purchased, field-bound
`InstalledSensor`/`SensorState` whose published 0.72 noise band should sharpen scouting and carry a
NAV-safe residual.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional.** Catalog lookup, cash debit, owner-hour charge,
  real-field binding, duplicate guard, noise reduction in pest/weed/stand scouting and single NAV
  posting are all live and source-verified. The gauge's scope leaks into moisture in two divergent
  scouting paths, the `get_sensors` description advertises output the handler never produces, the
  lifetime sensor cap counts expired devices forever, and `quantity > 1` bypasses the duplicate
  guard.
- Economic result: **Not demonstrated.** 18,000¢ posts once as a cash expense and the device is
  carried at exactly its cost (no mint), but the forced-liquidation basis applies the 0.5 sensor
  haircut (`FORCED_LIQUIDATION_HAIRCUTS.sensors = 0.5`, `scoring.ts:1097`), so a purchase lowers
  forced NAV by 9,000¢ and pays back only through unmeasured scouting precision. No committed
  artifact proves gauge profitability.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario
(`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is
**not re-probed** (source-only audit, per the batch rules); every claim below is source-verified
unless labelled otherwise.

Stage documents:

- [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md)
- [stage-02-install-binding.md](stage-02-install-binding.md)
- [stage-03-honest-error-band.md](stage-03-honest-error-band.md)
- [stage-04-decision-reach.md](stage-04-decision-reach.md)
- [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 5 Medium · 5 Low** (RG-01..RG-10).
