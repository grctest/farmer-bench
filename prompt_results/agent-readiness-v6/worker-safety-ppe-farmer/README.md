# worker-safety and PPE farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Certification, PPE, heat/ergonomic strain, bin-entry parity and employment filing/payroll are exposed with live Night callers and state-derived gates. The remaining gaps are economic visibility: no fixed-seed injury-prevention lane and no safety/PPE enabling opportunity.

Economic viability: Not verifiable from source alone. No fixed-seed protected-vs-unprotected lane exists; injuries are priced in Night rolls but persona profitability is unmeasured. Neither seed 1 nor the generic reference establishes zero-harm profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Crew certification, PPE stock, heat and ergonomic exposure, confined-space bin entry and employment paperwork. Out of scope: skill training depth, hiring-market depth, agronomy and marketing (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Certification | Fully functional by source | [stage-2-certification.md](stage-2-certification.md) |
| 3 | PPE | Fully functional by source | [stage-3-ppe.md](stage-3-ppe.md) |
| 4 | Heat and ergonomics | Fully functional by source | [stage-4-heat-ergonomics.md](stage-4-heat-ergonomics.md) |
| 5 | Bin entry | Fully functional by source | [stage-5-bin-entry.md](stage-5-bin-entry.md) |
| 6 | Employment | Fully functional by source | [stage-6-employment.md](stage-6-employment.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **WSP-5 (High, design):** no fixed-seed lane prices injury prevention; `V6_PERSONA_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1589`) has no safety/PPE entry and the committed reference leaves seed 1 unprofitable.
2. **WSP-7 (Low):** no safety/PPE opportunity in `src/farmbench/engine/profit-opportunities.ts`, so observation never points an agent at certification or PPE levers.

## Now-fixed / re-verified items

- **WSP-8 — RESOLVED (re-verified, source-verified).** The stale 'absent' claim is false: a private `advanceOwnerWellbeingTick` exists at `src/farmbench/engine/labor-system.ts:386` with callers at `:760` and `:1254`, wrapping exported `advanceOwnerWellbeing` (`wellbeing-system.ts:73`). Residual drift is path-only.
- **WSP-2 — FIXED (re-verified, source-verified).** `schedule_safety_inspection`/`complete_safety_inspection` are registered at `src/farmbench/tools/registry/labor.ts:2083,2161`.
- **WSP-4 — FIXED (re-verified, source-verified).** `rollInjury` folds PPE and certification into incident rolls (`labor-system.ts:194-220`) and owner exposure (`labor-system.ts:360`); `engine/safety.ts` now also exports `SAFETY_INCIDENT_COST_CENTS`.
- **WSP-6 — FIXED (re-verified, source-verified).** `get_safety_status` discloses `ppeStock`, `heatFactor`, `strainExposure` and `enablingTool` through `buildObservation`.
- **Bin-entry parity — FIXED (re-verified, source-verified).** `bin_entry` (`registry/operations.ts`) and `manage_storage action=enter_bin` (`registry/storage.ts:549`) both call `engine/bin-entry.ts#performBinEntry:160`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
