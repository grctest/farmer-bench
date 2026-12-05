# Stage 1 — Orientation

Public tools: `get_field_status` (`include_zones`), `get_zone_detail`,
`get_crop_guide`, `get_observation`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night/scheduler | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (`observability.ts:455-463`), phase `*`, cursor/limit ≤25, `include_zones!==false` defaults zones **on** (`:483`) | registry observe domain | field rows + zone rows (`zoneId/acres/cropId/yieldPotentialPct`, `:504-511`) | n/a read | `fieldHistory` (bounded 4), `zoneHistories` | `rotationPathogenPressure` published per field (`:637-643`) | none | `tools/registry/observability.ts#getFieldStatus` | SV — pass |
| Exposed | zone detail history | `get_zone_detail` (`observability.ts:1155`) | zone row incl. prior-crop history readout (`fieldHistory: (field.fieldHistory??[]).slice(-4)` at `:1048`) | read | `priorCropHistory` per zone | years-since derivable from persisted rows | none | SV — pass |
| Exposed | `get_crop_guide` (`observability.ts:1565`), enabling-tool hints at `:436` | read | catalog crop facts | read | — | interval facts via crop-quality constants (Stage 3) | none | SV — pass |
| Observable | history **before** commit | `buildObservation`/`buildZoneAlerts` publish field/zone state; `get_field_status` rows carry history-derived pressure, and history rows are state (not caller args) | agronomy reads same persisted history (`agronomy.ts:1439,1985`) | — | `withFieldHistory`/`withFieldAndZoneHistory` writers in harvest/planting completion | agent can compute `yearsSince` pre-plant from returned rows | — | `engine/field-history.ts#yearsSinceHistoryCrop:100-116` | SV — pass |
| Reachable | pagination | limit>25 → `BATCH_TOO_LARGE`; unknown explicit field id → `UNKNOWN_ID` (`observability.ts:466-494`) | cursor paging at 25 | — | — | explicit errors, non-destructive | — | SV — pass (agent must page fields >25; cursor is disclosed) |

## Trace

History visibility does not depend on a plan: `fieldHistory` is written by
planting/harvest completion (`withFieldAndZoneHistoryOncePerCropYear`,
`field-history.ts:444-468`, bounded to the last 4 seasons) and merged from
zone series latest-per-year (`mergeFieldZoneHistoriesToField:339-359`).
Zone-less and zoned fields therefore expose the same pre-plant evidence —
except that the *acceptance verdict* itself (penalty factor, reasons) is not
published in these rows (Stage 3 gap): the agent sees raw history + pathogen
pressure, not `rotationAcceptance` output. That is friction, folded into R-01's
fix (publish verdict pre-plant), not a separate ranking.

**Stage verdict: Fully functional (source-verified)** for discovery.
Runtime not re-probed.
