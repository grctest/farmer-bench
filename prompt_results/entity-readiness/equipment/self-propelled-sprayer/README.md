# Self-propelled sprayer — entity readiness audit

- Entity: `sprayer_self_propelled` machine "Self-propelled sprayer"
- Prompt: `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`
- Repo root: `/workspace/farmer-bench`
- Evidence base: direct source and catalog reads; `lat.md` as design intent. No test run, check chain, model provider or dispatcher probe.
- Persona record for arithmetic: seed `1`, ruleset `standard`, opening scenario `realism`, horizon 365 days. No run executed.

## Overall verdict

**Partially functional -> Partially functional** (unchanged after re-verification).

### Enhancement pass

All 7 original findings re-derived from current source and confirmed (7 confirmed / 0 corrected / 0 invalidated / 0 new). No verdict change: the technical loop is broadly wired, and the cold-exposure cap (High), automatic Night lay-up spend (Medium) and NAV-at-mint overstatement (Medium) remain. Runtime not re-probed.

- **Technical support:** the catalog identity (`spray` + `transport_machine`), T3 certification gate, 35-day lead with horizon guard, delivery gating, drift/label gates, applicator + WPS certification gate, 180-day sprayer calibration with real crop_protection waste and a drift notice, 12 L/h / 400 L fuel, wear, service, breakdown, repair, sprayer-aware lay-up, sale and auction are wired. Gaps: the cold-exposure annual cap is absent, the Night lay-up spends without request, NAV at mint exceeds the sale quote, and the 35-day lead plus two certifications make reachability a real scheduling constraint.
- **Economic viability:** **not established.** No fixed-seed run. This is a 140,000¢-class machine whose value depends on timely passes; chemical waste and missed windows are the main economic risks.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 01 | Identity, catalog and acquisition | Fully functional (conditional on T3 certification; 35-day lead) |
| 02 | Work enabled and compatibility | Fully functional |
| 03 | Best/worst field conditions | Fully functional |
| 04 | Settings and calibration | Fully functional |
| 05 | Operation, capacity, buffers, refuelling | Fully functional |
| 06 | Wear, service and breakdown | Fully functional |
| 07 | Repair and parts | Fully functional |
| 08 | Winter lay-up and cold start | Partially functional |
| 09 | Interaction with the enterprise served | Fully functional |
| 10 | Resale, auction and NAV | Partially functional |
| 11 | Failure modes and recovery | Fully functional |
| 12 | Profit, invariants and repeatability | Not verifiable (economic) / partially functional (technical) |

## Top findings

1. **SPS-01 (High) — Cold-exposure annual cap is not implemented.** `src/farmbench/engine/machinery-system.ts:2534-2593`.
2. **SPS-02 (Medium) — Automatic Night lay-up spends 8,500¢ without request or funds check.** `src/farmbench/engine/machinery-system.ts:2404-2474`.
3. **SPS-03 (Medium) — New-machine NAV is stamped at cost while the sale quote is 25% lower.** `src/farmbench/tools/registry/machinery.ts:1147-1181`, `src/farmbench/engine/machinery.ts:565-580`.
4. **SPS-04 (Medium) — Acquisition needs T3 certification and a 35-day lead; the usable order window ends on day 330.** `src/farmbench/engine/equipment-acquisition.ts:38-50`, `src/farmbench/tools/registry/machinery.ts:959-974`.
5. **SPS-05 (Low) — Prompt cites module-private Night functions as exports.** `src/farmbench/engine/machinery-system.ts:1166,2323,2404,2614`.
6. **SPS-06 (Low) — `dieselQuoteCentsPerL` is in machinery, not fuel-pricing.** `src/farmbench/engine/machinery.ts:1329`.

## Deliverables

`stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.

## Scope

Only the sprayer and the systems its work depends on (certifications, chemicals, drift, calibration, contractor fallback). Sprayer-applicator and WPS-handler certifications are capacity gates, not an operator-management simulation.
