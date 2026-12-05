# 96 Verification (method & limits)

- **No bash/shell, tests, lint, typecheck, lat check, scripts or providers.** Read/glob/grep/
  lat_locate only; writes only under this folder. **Runtime NOT re-probed** (seed `1` recorded
  example only; no dispatcher-success claim).
- Docs: prompt 96 in full; `README.md`/`CHANGELOG.md`; `lat.md/flowers.md` full; targeted greps
  of `crops.md`, `spatial-realism.md`/`spatial-internals.md`, `scheduler.md`,
  `catalog-domains.md`, `precision-agronomy.md`, `engine-support.md`, `architecture.md`,
  `invariants.md`, `tools.md`. §1-named `agent-readiness.md`/`remediation-state.md`/
  `code-quality-improvements.md`/`navigation.md` absent under `lat.md/` (glob-verified);
  `lat_locate` no matches (index unavailable) — direct reads used.
- Grep-verified: zone bounds (`field-zones.ts:31-54`), `plantZone`/`validateZonePlant`/
  `harvestZone`/`fieldRollupCropId`, fan-out callers in `registry-work-order-*.ts`,
  `buildZoneAlerts`+`lotZoneIdFromId`, commit writer stripping (`crop-zone-commit.ts:449-465`),
  `InventoryLotState` field absence, duplicate sweep, `zoneStandPlanterParity` single match,
  zone-tool availability absence.
- KEY derivation (labelled source-derived, arithmetic on strings): `lotZoneIdFromId("L-F-Z-01-cut_flowers-cut1","F")` → `Z-01-cut_flowers` ≠ `Z-01`. ZO-B collision is conditional on a lot surviving into the next year — **not** runtime-probed.
- Runtime-unverified: actual alert output after a real zoned harvest, cross-year collision in a live run, per-zone profit.
