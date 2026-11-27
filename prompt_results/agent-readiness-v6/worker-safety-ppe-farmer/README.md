# Worker-safety and PPE farmer — agent readiness v6

## Overall verdict

**Partially functional.** Certification, PPE purchase, heat/ergonomic injury rolls, bin-entry gates, employment filings and workers-comp are all live through the public surface. Most dated findings are closed in current source: safety-inspection tools are registered, PPE/certification now reduce injury rolls, and `get_safety_status` exposes PPE stock, heat factor and per-worker strain. Residual debt is discovery (no safety opportunity lever), a stale symbol citation, and the absence of a persona counterfactual. Economic viability is **not verifiable**.

- Technical support: Partial — protection mechanics are live and gated; discovery is thin.
- Economic result: Not verifiable — no runtime probe and no safety/PPE counterfactual lane.

## Scope

Injury-prevention manager certifying operators, stocking PPE, managing heat and ergonomic exposure, gating bin entries and filing employment paperwork over 365 days. Out of scope: agronomy, trade, expansion, skill-building depth (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Dated reports in this folder preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; ruleset `standard` (and `realism_v1` noted); default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Certification | Fully functional (technical) | [stage-2-certification.md](stage-2-certification.md) |
| 3 PPE | Fully functional (technical) | [stage-3-ppe.md](stage-3-ppe.md) |
| 4 Heat and ergonomics | Partially functional | [stage-4-heat-ergonomics.md](stage-4-heat-ergonomics.md) |
| 5 Bin entry | Fully functional (technical) | [stage-5-bin-entry.md](stage-5-bin-entry.md) |
| 6 Employment | Fully functional (technical) | [stage-6-employment.md](stage-6-employment.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **WSP-5 (High, design):** no fixed-seed counterfactual lane prices injury prevention; `V6_PERSONA_LENSES` contains no safety/PPE lane and `profit-opportunities.ts` has no safety opportunity.
- **WSP-7 (Low):** no safety/PPE entry in the opportunity catalog, so no enabling opportunity points an agent at certification or PPE levers.
- **WSP-8 (Low, stale citation):** prompt cites `advanceOwnerWellbeingTick`; current owner tick is `advanceOwnerWellbeing` (`src/farmbench/engine/wellbeing-system.ts:71`).

## Closed since the dated prior report (source-verified)

- WSP-2: `schedule_safety_inspection` and `complete_safety_inspection` are registered at `src/farmbench/tools/registry/labor.ts:2083,2161`.
- WSP-4: `rollInjury` now uses `isSafetyCertified` and passes `ppeFactor` and certification into `ergonomicInjuryRate` (`src/farmbench/engine/labor-system.ts:190-200`).
- WSP-6: `get_safety_status` now reports `ppeStock`, `heatFactor`, per-worker `strainExposure` and `enablingTool` (`src/farmbench/tools/registry/observe.ts:1359-1387`).
- Bin-entry parity: `bin_entry` (`operations.ts:591`) and `manage_storage action=enter_bin` (`storage.ts:1288,1516`) share state-derived authority.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
