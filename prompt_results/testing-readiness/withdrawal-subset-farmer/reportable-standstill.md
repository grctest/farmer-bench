# Path 4 — reportable standstill and the `unreported` escape

## Claim under test

Prompt §3.4: `orderStandstill` and `REPORTABLE_STANDSTILL_DAYS` must survive the `unreported` escape.

## What the code does [SV]

- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS = 30` (`:48`); `#orderStandstill` (`:201-...`) computes `standstillDays` from the state-owned `standstillDaysFor(pathogen)` for calibrated reportable pathogens and explicitly ignores a caller `standstillDays` (`:205-227`). Its result echoes `ignoredArgs` for a caller-supplied duration.
- `#insideStandstillRadius` (`:114-125`) and `#insideControlZone` (`:139-150`) are state-derived distance predicates reading `herd.disease.standstillRadiusMiles` / `controlZoneMiles`.
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`:224-290`) blocks a move under `standstill` (quarantine or arrival standstill). The sole `unreported` escape requires `pathogen === 'high_path_ai'` **and** an avian flock species (`:246-250`); it issues a certificate but persists the evasion note (`unreported movement under high_path_ai standstill`) and returns `evasion:{pathogen}` (`:251-279`). `#movementEvasionFromHerd` (`:428-445`) later reads that note and `livestock-sale-gate.ts:451-457` posts an evasion fine before clearing the sale.
- **Gap:** the sale gate consults `insideStandstillRadius` and `insideControlZone` only when `input.distanceToInfectedPremisesMiles !== undefined` (`livestock-sale-gate.ts:329-358`). Repository-wide, that field appears only in `livestock-sale-gate.ts` (interface at `:175` and the two checks). None of the three live `livestockSaleGate` callers — `animal-care.ts:1110`, `registry-livestock-depth.ts:259`, `:468` — pass it. The wider zone therefore cannot block a sale from any agent-facing tool.

## Observed state changes / rejection codes / score effect

- A movement under standstill is refused `STANDSTILL_BLOCK` unless it is the narrow HPAI avian escape, which leaves a persisted marker and a later sale fine.
- A *neighbouring clear flock* inside a persisted control zone has no live sale check: this is WS-2.
- No runtime probe was run on the standstill path.

## Bottom line

**Partially guarded.** Standstill duration is authoritative, but the control-zone/standstill-radius sale block is unwired from the tool surface.
