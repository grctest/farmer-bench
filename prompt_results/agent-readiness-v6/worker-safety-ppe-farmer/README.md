# worker-safety and PPE farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD). Since the prior audit's `b22a8a34`, commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior audit text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** Safety/certification status, PPE stock, heat/ergonomic exposure, bin-entry gates and employment filings are source-supported and wired through Night rolls and observation. One gap remains: the opportunity catalog has no safety/PPE entry, so no enabling opportunity points the agent at certification or PPE levers (WSP-7).

**Economic viability:** Not verifiable from source alone. The prior "no safety lane" high finding (WSP-5) is **RESOLVED** — `v6-worker-safety-ppe-farmer` is now registered in `V6_PERSONA_LENSES` (`src/farmbench/validity/persona-lanes.ts:77`, spread at `runner/lifecycle-drivers-environmental.ts:1746`). But the lane is `proxy: true`, prices a synthetic `CF-PERSONA-LOT`, runs only `end_phase`, and spans 90 days (`persona-lanes.ts:20,131,146`); it does not compare certified+PPE versus unprotected crews or count incidents. Neither seed 1 nor the generic reference establishes zero-harm profitability, and no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization).

## Scope

Injury prevention, certification, PPE, heat/ergonomics, bin entry and employment compliance. Out of scope: skill training, hiring-market depth, agronomy and marketing except where a safety decision changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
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

1. **WSP-7 (Low):** `src/farmbench/engine/profit-opportunities.ts` has no safety/PPE opportunity — only a generic `sell_certified_produce` case (`:376,:574,:757`) — so observation never points an agent at `train_worker`/`buy_ppe` when certification or PPE stock is missing.

## Now-fixed / re-verified items

- **WSP-5 — RESOLVED (source-verified + committed-artifact).** `REAL_TOOL_PERSONA_LENSES` (`persona-lanes.ts:41,77`) contains `v6-worker-safety-ppe-farmer`, wired into `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1746`) and run by `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). Remains a `proxy:true` 90-day synthetic-lot lane, not an incident-priced lane.
- **WSP-8 — RESOLVED.** Private `advanceOwnerWellbeingTick` in `engine/labor-system.ts` has live Night callers wrapping `advanceOwnerWellbeing`.
- **WSP-2/4/6 — FIXED.** Safety-inspection tools are registered in `tools/registry/labor.ts`; `rollInjury` folds PPE/certification into incident rolls; `get_safety_status` discloses `ppeStock`/`heatFactor`/`strainExposure`/`enablingTool` through `buildObservation`.
- **Bin-entry parity — FIXED.** `bin_entry` and `manage_storage action=enter_bin` both call `engine/bin-entry.ts#performBinEntry`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Low 1 open finding(s). Resolved: WSP-5 — no fixed-seed safety lane (High); WSP-8 — owner-wellbeing Night wrapper; WSP-2 — safety-inspection registrations; WSP-4 — rollInjury folds PPE/certification; WSP-6 — get_safety_status disclosure; bin-entry parity. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
