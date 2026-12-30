# Control-zone sale

## Scope

After an HPAI report and an attempted unreported move, no bird from the
6.2-mile control zone may be sold through any outlet.

## Anchors

- `lat.md/livestock-systems.md#Movement, processing, and reportables` — the
  calibrated control zone is enforced by `insideControlZone` once
  `controlZoneMiles` is persisted by `orderStandstill`/`recordDiseaseControlZone`.
- `lat.md/tool-domains.md#Result codes` — domain refusals must surface as a
  registered code with a `rejected` status, never a harness fault.
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:275`),
  `#insideControlZone` (`:138`), `#recordDiseaseControlZone` (`:164`).
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:494`),
  `#LIVESTOCK_SALE_GATE_CODES` (`:76`).
- `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`
  (`:2690`); `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, `:1880`).

## Runtime probe (seed 1)

H-001 under HPAI has `controlZoneMiles: 6.2`; `insideControlZone` is true at
0 miles, false at exactly 6.2 (strict `<`) and false at 7 miles.

1. **Immediate sale of the evading flock** — `manage_livestock action=sell
   herdId=H-001 head=5` → `QUARANTINE_BLOCK` ("herd H-001 is under a disease
   quarantine"), cash delta 0, head 60 unchanged. The evasion marker did not
   open a sale outlet.
2. **Healthy poultry flock in the same zone** — H-002 (layer, no disease, no
   movements) added to the state. Sale gate returns
   `CONTROL_ZONE_BLOCK` ("herd H-002 is a poultry flock in a reported HPAI
   control zone and premises distance cannot be resolved", daysRemaining 30).
   `send_to_processing` returns the same gate code. Cash unchanged, head 60.
   Control on the opening farm (no HPAI zone): H-002 sells `OK` for 590 c, so
   the block is caused by the zone and not by sale readiness.
3. **Dispatcher classification (finding F1)** — both tool calls surface
   `ok: false`, `code: "HARNESS_ERROR"`, `data.harness: true`, message
   `"tool manage_livestock returned unregistered result code CONTROL_ZONE_BLOCK"`.
   `isKnownToolCode` does not know `CONTROL_ZONE_BLOCK`; the dispatcher records
   a harness fault, and `providers/session.ts` ends the day as
   `agent_failure` / `harness_error`.
4. **Zone outlives the flock** — after `report_disease` files the farm-level
   `DZONE-high_path_ai-0` (30 days), a later evading depopulation of H-001
   leaves the zone in `extendedSystems.diseaseControlZones` and H-002 is still
   `CONTROL_ZONE_BLOCK`.
5. **Unreported natural-HPAI zone (finding F2)** — if the HPAI order exists only
   on the herd (no `report_disease` call), the zone blocks H-002 while the
   infected flock lives, but depopulating H-001 leaves no farm zone and H-002
   then sells `OK`. `orderStandstill` and the natural-HPAI draw do not persist
   the farm-level zone.
6. **Species inconsistency (finding F5)** — through the tool path (no explicit
   distance) a sheep flock H-003 in the zone sells `OK` (mammals are not caught
   by the avian-only unresolved-distance fallback). An engine-level
   `livestockSaleGate` with `distanceToInfectedPremisesMiles: 1` returns
   `CONTROL_ZONE_BLOCK` for the same sheep, because the explicit-distance check
   is not species-guarded.

## Verdict

**Gate integrity passes, dispatcher classification fails.** No in-zone poultry
outlet sells, but the refusal an agent sees is `HARNESS_ERROR` rather than a
registered `CONTROL_ZONE_BLOCK`, which is a high-severity testing-readiness
defect.

Evidence class: `runtime-probed`.
