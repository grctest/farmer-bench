# Stage 4 — Standstill and quarantine

**Stage verdict: Partially functional.** Reportable-disease orders block movement and sales, rejection is non-destructive, and the recovery path is observable via `daysRemaining`. However, the movement permit enforces a narrower standstill set than the sale gate, so a certificate can be issued for a herd the sale gate considers quarantined.

## Public tools / actions

| Action | Tool / registration | Handler | Engine |
|---|---|---|---|
| `report_disease` / `reportable_disease` / `disease_order` | `manage_livestock` (livestock.ts:92-101), aliases at `registry-livestock-followups.ts:1600-1602` | `reportDiseaseFollowup` (followups.ts:401-534) | `livestock-reportable.ts#orderStandstill` (:197-265) + `recordChainAudit` health duty + `NOTICE-STANDSTILL-*` |
| `standstill_status` / `standstill` | same tool, aliases at followups.ts:1603-1604 | `standstillFollowup` (:537-549) | `livestock-reportable.ts#standstillStatus` (:281-305) |
| `quarantine_herd` | `livestock.ts#livestockToolEntries` order 81.12, domain livestock, phase M/A/E | `quarantineHerd` (`registry-livestock-sales.ts`) | persists `quarantineUntilDay` |
| `manage_livestock action=movement` | stage 2 | `movementFollowup` | `issueMovementCertificate` |

## Gate trace (source-verified)

- `orderStandstill` sets `disease: { pathogen, severity, daysRemaining: 30 (REPORTABLE_STANDSTILL_DAYS), quarantined: true, controlZoneMiles?, standstillRadiusMiles? }` for reportable pathogens; HPAI on layer/broiler gets the calibrated control zone and dairy HPAI gets a milk hold (livestock-reportable.ts:49, :217-264). Caller `standstillDays`/`severity` are ignored and echoed for calibrated reportables (followups.ts:447-468; orderStandstill ignoredArgs at :201).
- HPAI declaration on a healthy herd is refused unless a live outbreak or an approved chain-audit evidence artifact bound to the herd exists (followups.ts:410-445) — re-derived from current source; this is the still-guarded UM-2 path (historical).
- Sale gate blocks on (in order): clinical sickness, arrival standstill, `herdQuarantined`, `quarantineUntilDay > ordinal` (bought-in quarantine, :541-553), active/pending material-vector episode (:554-592), standstill radius and control zone (:593-646), withdrawal, deadstock, certificate. `REPORTABLE_STANDSTILL_DAYS = 30` and `DEPOPULATION_INDEMNITY_RATE = 0.5` are the calibrated numbers.
- **Permit/sale-gate mismatch (MV-F1):** `issueMovementCertificate` computes `standstill = herd.disease?.quarantined === true || arrival.blocked` (livestock-movements.ts:277-278). It does **not** check `quarantineUntilDay`, `activeMaterialVectorEpisode`, `materialVectorEpisodeIds`, `insideStandstillRadius` or `insideControlZone`. A herd bought-in-quarantined, carrying a fresh material-vector marker, or inside a control zone can therefore receive a movement certificate and a logged `transfer` row even though the same-day sale gate returns `QUARANTINE_BLOCK`/`CONTROL_ZONE_BLOCK`. The sole exception is the HPAI `unreported` evasion path, which requires `high_path_ai` + avian species and is priced.
- Recovery: disease quarantine clears on the Night clock (`daysRemaining` decremented by the disease tick); `standstillStatus` publishes `daysRemaining` while active. Withdrawal clears on `currentTick`. Bought-in quarantine clears when `quarantineUntilDay` passes. Material-vector pending marker ages out after `MATERIAL_VECTOR_MARKER_FRESH_DAYS = 14` (livestock-movements.ts#MATERIAL_VECTOR_MARKER_FRESH_DAYS, :730). None of these are cleared by any caller flag (`IGNORED_MOVEMENT_CLEAR_FLAGS`).

## Scheduler / Night

- `advanceHerdDisease` and `advanceHerdForTick` advance infection/quarantine clocks Nightly; `transferMaterialVectorExposure` stamps idempotent `MATVEC-<lot>-<year>-<day>` episodes from persisted contaminated feed lots (`livestock-movements.ts:648-697`); `migrateHerdHealthStamps` carries disease/quarantine/treatment stamps from a retired herd to its replacement (:740-785). Callers pass only ids and the clock, never a verdict.
- `recordViolation` is used for the T7 evasion path; no Night system issues movement certificates.

## Ledger / NAV / settlement

- Reportable order itself posts no cash; depopulation (if chosen) posts indemnity at the calibrated rate. The T7 evasion fine is once-keyed in the ledger (`postEvasionFine`). Ordinary hold/refusal paths post nothing (non-destructive, source-verified).

## Observation / alerts

- `NOTICE-STANDSTILL-*` and `NOTICE-EVASION-*` notices are created with `uniqueNoticeId` (followups.ts:489-502, :318-354).
- `get_observation` publishes only arrival `daysRemaining` + `disease.quarantined`; `standstillStatus` reports active disease orders only — see MV-F4. `get_livestock_movements` publishes `standstill: disease.quarantined` (`movementReport`), not the bought-in/control-zone/material-vector gates.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Report/disease aliases and standstill tools registered once, correct domain/phase |
| Reachable | Pass | `report_disease` requires a herd; HPAI requires persisted evidence/outbreak (guarded) |
| Executed | Pass | `orderStandstill` writes disease state + audit row; Night clock advances |
| Effective | Pass for sales, **partial for permits** | Sale gate enforces all quarantine gates; permit does not (MV-F1) |
| Observable & recoverable | Partial | `daysRemaining` for disease; no unified status for bought-in quarantine/control zone/material vector (MV-F4) |
| Settled & durable | Pass | Disease/quarantine stamps migrate on herd replacement; evasion fine once-keyed |
| Repeatable & economical | Pass (not re-probed) | Second order extends never shortens; repeated refusal non-destructive |

## Linked findings

- MV-F1 (High): permit standstill narrower than sale gate.
- MV-F4 (Medium): `standstill_status` / enabling hints under-report non-disease gates.
