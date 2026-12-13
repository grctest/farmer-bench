# Outlet: elevator settlement (`settle_elevator`)

Information path: a hauled bushel lot settled at the elevator must grade,
shrink, dry and honour holds exactly like the spot outlet.

Docs: `lat.md/marketing-channels.md#Elevator and freight`,
`lat.md/persistence.md#Run store`.

## Source authorities

- `src/farmbench/tools/registry/logistics.ts#settle_elevator`
  (`:1439-1990`): requires `lot.storageStructureId === 'elevator'`, runs
  `assertLotSaleable` (`elevator.ts:453-530`), lien and buyer-standing gates,
  then `elevatorScaleShrink` (`:1665`) and `elevatorDryingFeeCents` (`:1655`)
  and `settledLotPriceCents` with `lotQualityPricingInputs` (`:1750-1791`).
- `src/farmbench/engine/elevator.ts#assertLotSaleable`: severe-moisture and
  ornamental/bushel gate only; returns `null` (saleable) for any non-`bu` unit
  or absent moisture/profile.
- `src/farmbench/tools/registry/logistics.ts#haul_load` (`:955-990`) requires
  `lot.unit === 'bu'`, so only bushel grain can reach the elevator.
- `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`
  (`:553-600`) is not imported or called anywhere in `logistics.ts`; the file
  imports only `lotBinTemperatureC` from food-safety (`:70`).

## Verified behavior

- Grade, moisture shrink, drying fee, mycotoxin sample downgrade, bin-mixing
  downgrade, malting and certification stages all apply and reconcile to cash
  through the settlement ticket.
- Replay guard: `elevatorSettlementTicketId` plus the recorded-settlement
  lookup returns `ALREADY_SETTLED` before a second posting.
- Gap: the persisted hold/quarantine/unsound-grade gate
  (`lotHoldUntilTick`, `quarantined`, `UNSOUND_LOT_GRADES`, floor-egg
  contamination) is not applied here, unlike `sell_spot` and donation/feed
  outlets. Today holds are stamped only on non-bushel lots (honey `lb`,
  quarantined milk/eggs), which `haul_load` refuses, so no held lot is
  currently elevator-reachable; a future hold on a bushel lot would settle.
  Recorded as F-35-2 (Low).

Runtime: not re-probed.
