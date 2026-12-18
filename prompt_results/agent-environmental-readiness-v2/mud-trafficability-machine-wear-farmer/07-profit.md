# Stage 7 — Profit

Question: does a fixed-seed year punish pushing through mud and reward patience?

## What works

- **source-verified** both sides are priced: waiting keeps the order paused (calendar/due-day risk through `resumeWindowOpen`, `carry-over.ts:565-575`), while forcing pays extra fuel and wear and raises breakdown odds
  ([05-wear-and-fuel.md](05-wear-and-fuel.md)).
- **committed-artifact** a mud lens is published: `mud-trafficability-machine-wear-farmer` in
  `COUNTERFACTUAL_SPECS` (`lifecycle-drivers-environmental.ts:1053-1059`) records a NAV delta of
  `+57,414` cents on seed 3, `pass: true`, in `docs/reference/scripted-year-baseline.json`
  (one of the 120 committed lens entries).
- **committed-artifact** trafficability does have blocked days in shipped profiles (mostly
  freeze-driven, `lat.md/weather.md:80`), so the decision is reachable in a 365-day run.

## Gaps

- **source-verified (carried, F5)** no lens pairs "wait for fit" against "force the pass":
  the published mud lens compares a firm/no-compaction field against a muddy/worn one, not
  a decision. `COUNTERFACTUAL_LENSES` has no traffic wait/force arm.
- **source-verified** the mud lens's machine-wear arm is inert: `fieldLens` patches
  `{condition, resaleValueCents}` (`SOUND`/`WORN`, `lifecycle-drivers-environmental.ts:772-773`)
  onto a *field* (`patchFirstField`, `:258-267`), but `FieldState` has no such members
  (`state/field-state.ts:33-120`) and no reader prices them; only `compaction` moves NAV.
- **source-verified** the lens harness runs one day by default (`horizonDays` absent →
  `days ?? spec.horizonDays ?? 1`, `scenario-library.ts:896-915`), so no multi-day NAV
  metric exists for mud decisions.
- **unproven without a run** because the wet threshold is rarely reached, a seed may never
  present a mud decision at all; a lens would need a saturated-opening transform
  (`lat.md/weather.md:80`, [02-trafficability.md](02-trafficability.md)).

## Fix

- Add a `traffic_wait`/`traffic_force` paired lens with a saturated-soil opening transform, a
  multi-day horizon and a NAV metric, and publish fuel, wear and yield deltas.
- Fix the mud lens to patch a machine through `machineTransform` (or relabel its seam to
  `field.compaction` only) and regenerate the reference artifact.
