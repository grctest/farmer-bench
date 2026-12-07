# Consequence audit — combines and headers

Scope: `combine_class7`, `combine_class9`, `grain_header_20ft`, `corn_header_8row`;
trucks, bins, dryer, fields and markets only as coupling paths.

## Run identity

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 for stored-lot/year memory). **Runtime not
re-probed.**

## Overall verdict: Partially functional

Technical support: combine settings convert to rotor loss and cracked-grain
dockage and are applied once to the harvest lot (`combineLossFromSettings`,
`applyCombineLoss`, `hasCombineLossApplied`). Header mismatch is refused at
order creation (`headerMismatchAtOrder`). Rock ingestion prices damage + 2-day
downtime (`rockIngestionOutcome`, `applyHarvestDowntime`). Headers take their own
cutterbar breakage hazard from cutting hours (`headerBreakageHazard`,
`workingHeaderMachineId`). Fire/spill/sale use the shared machinery seams.

Economic result: the combine-loss debit is skipped for a machine with neither
`calibrationDays` nor `combineSettings` (`machinery-system.ts:1466-1471`), so a
never-calibrated opening combine can harvest with no rotor/dockage loss even
though calibration is "overdue by construction". Whether rock presence and
buyer refusal are wired end to end was not verified.

## Files

`gate-01…10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Opening fleet has `combine_class7` and both headers; `combine_class9` is
  purchase-only (T2, 35-day lead).
- `combine_class7` catalog fuel tank is 500 L (grain tank 350 bu); `combine_class9`
  is 700 L (420 bu).
