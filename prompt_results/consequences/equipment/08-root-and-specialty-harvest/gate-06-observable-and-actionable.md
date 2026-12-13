# Gate 6 - Observable and actionable

Scope, timing, frost, bruise, moisture, cooler, demand and repair alerts disclose
cause, severity, ids, deadline and enabling tool before loss.

## Verified observations (source-verified)

- **Scope refusal:** activation verdicts carry code, machine/attachment ids,
  crop id and `enablingTool: configure_machine` (`machineCapabilityVerdict`).
- **Cut window:** booking is refused with `CROP_NOT_MATURE` and day/year; the
  observation publishes `cutsThisYear`/`expectedCutsPerYear`
  (`observability.ts:725-731`).
- **Root holding:** `rootHoldingAlerts` emits `root-holding:<lot>` at medium
  severity with elapsed/window days and `enablingTool: sell_spot`, plus a
  low-severity `UNPUBLISHED_HOLDING_WINDOW` notice when the catalog window is
  missing (`crop-quality.ts:416-463`; consumed at `observe.ts:411`).
- **Frost:** `ROOT_FROST_EXPOSURE` notice id includes year/day/lot and the loss
  percent, with "re-clamp or sell" guidance (`crop-quality.ts:505-514`).
- **Flower expiry/settlement:** `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` and
  `FLOWER_SETTLEMENT` notices, keyed by lot and settlement key, mirrored onto the
  deadline wall (`flower-enterprise.ts:951-1000`).
- **Breakdown:** a paused order surfaces an alert naming `repair_machine` and
  `activate_work_order` (`tools.md#Observations`).

## Gaps

- **Bruise/moisture:** the potato cure forecast `potatoFieldCureForecast`
  exists but is not published in the field observation (no caller in
  `observe-views.ts`), so bruise/stone-driven downgrade is only visible after
  harvest on the lot.
- **Holding alert timing:** the root alert fires only after the window is
  exceeded - after loss has begun - not before it (F8).
- **Cooler capacity:** nothing warns that a harvested flower lot is consuming
  cooler-grade decay without holding capacity (F3).

## Verdict

Actionable for scope, cut window, frost, expiry and breakdown. Not
pre-emptive for holding windows, bruise forecast and cooler capacity.
