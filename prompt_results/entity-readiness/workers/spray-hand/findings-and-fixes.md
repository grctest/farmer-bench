# Findings and fixes — Spray hand (renewed analysis, 2026-11-30 current-source trace)

Scope: only Spray hand. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 6 finding(s) remain open.

## Open findings

### SH-06 — High — High — No authorized fixed-seed 365-day run; role profitability not runtime-probed.

### SH-02 — Medium — Medium — Both earned certs satisfy the `spray_hand` mapping without a seam specialty (the `effectiveSpecialty` cert-equivalence), so the tool description's 'plus specialty' wording is stricter than code.

`scheduler/index.ts:334-341,373-377`; `field-work.ts:218`

### SH-03 — Medium — Medium — Wind/hive/neighbour conditions are partly advisory: standard mode prices bad-condition exposure while booking; strict mode hard-blocks.

`field-work.ts:218`; `spray-ticket-terms.ts:221-284`

### SH-04 — Medium — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured, night-exposed.

`labor-system.ts:876-893,1020-1044`

### SH-05 — Medium — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted.

`labor-system.ts:1057-1061,1100-1226`; `labor-payroll.ts:19`

### SH-01 — Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority.

`labour-management.ts:22,514,717`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Cert gates and typed drift decision | previously reported | `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate assignment; strict mode hard-blocks wind/rain; `sprayDriftDecision`, `windMphFromMs`, `windTowardSensitiveFromBearing`, `applicationConditionsFromGeometry` (`application-constraints.ts`) with `DRIFT_MIN_WIND_MS`/`MPH_PER_MS` | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| SH-01 | Low | OPEN — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labo |
| SH-02 | Medium | OPEN — Medium — Both earned certs satisfy the `spray_hand` mapping without a seam specialty (the  |
| SH-03 | Medium | OPEN — Medium — Wind/hive/neighbour conditions are partly advisory: standard mode prices bad-cond |
| SH-04 | Medium | OPEN — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injur |
| SH-05 | Medium | OPEN — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted. |
| SH-06 | High | OPEN — High — No authorized fixed-seed 365-day run; role profitability not runtime-probed. |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

