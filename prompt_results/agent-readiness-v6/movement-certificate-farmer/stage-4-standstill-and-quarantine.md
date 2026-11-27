# Stage 4 — Standstill and quarantine (fully functional)

Reportable-disease orders and the Night disease clock block movement and sales; rejection is non-destructive and release is observable.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=report_disease\|reportable_disease\|disease_order`, `standstill_status` (`livestock-reportable.ts`) |
| Reachable | Pass | source-verified | livestock domain, phase M/A/E |
| Executed | Pass | source-verified | `orderStandstill`, `standstillStatus` (`livestock-reportable.ts`), `REPORTABLE_STANDSTILL_DAYS=30` |
| Effective | Pass | source-verified | `herd.disease.quarantined` → `QUARANTINE_BLOCK`; standstill radius/control zone in `livestockSaleGate` |
| Observable | Pass | source-verified | `pathogen`, `daysRemaining` returned on rejection |
| Settled | Pass | source-verified | non-destructive; `unreported:true` is a guarded violation that posts an evasion fine (once-only) |
| Repeatable | Pass | source-verified | seeded disease clock |

## Trace

`issueMovementCertificate` blocks a move under `herd.disease?.quarantined === true` or arrival standstill. The single guarded exception is `unreported:true` for `high_path_ai` on a layer/broiler flock; it appends a `transfer` movement with an evasion note that `movementEvasionFromHerd` reads, and `postEvasionFine` charges up to 25,000c once per movement id (`livestock-sale-gate.ts`). This is a violation path, not a legal bypass.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Standstill orders block movement | source-verified | `livestock-movements.ts#issueMovementCertificate`, `livestock-reportable.ts#orderStandstill` |
| Evasion priced, not free | source-verified | `livestock-sale-gate.ts#postEvasionFine` |

No finding at this stage. No runtime probe.
