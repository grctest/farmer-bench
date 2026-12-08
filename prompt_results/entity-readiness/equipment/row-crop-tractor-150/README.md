# Row-crop tractor (150 hp) — entity readiness audit

- Entity: `row_crop_tractor_150` machine "Row-crop tractor (150 hp)"
- Prompt: `prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`
- Repo root: `/workspace/farmer-bench`
- Evidence base: direct reads of current source and catalog; `lat.md` as design intent. No `bun test`, check chain, model provider or dispatcher probe.
- Persona record for arithmetic: seed `1`, ruleset `standard`, opening scenario `realism`, horizon 365 days. No run executed.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged after the enhancement pass).

- **Technical support:** identity, acquisition, power gating, wear, fuel, service, breakdown, repair, lay-up, cold-start refusal, sale and auction are wired. Gaps: the cold-exposure annual cap is absent, the Night lay-up spends without request, NAV at mint exceeds the sale quote, and 200 hp implements are refused only by the power gate (which is correct here) while over-power pairing on the 300 hp tractor is not warned.
- **Economic viability:** **not established.** No fixed-seed run; the 150 hp tractor is a 70,000¢-class machine with 14 L/h burn and a 25% resale haircut at mint.

## Enhancement pass (2026-12-08)

Re-verified every finding against current source: **8 confirmed / 1 corrected / 0 invalidated / 0 new**. The corrected finding is RC150-03: the NAV-vs-sale-quote split also hits the opening fleet (3,800,000¢ NAV vs ~427,500¢ quote for the opening unit), not only new purchases; severity is unchanged. Cross-report collisions: the cold-exposure cap fix (RC150-01) is the same change as RC300-01, RH-05 and S2-F05, and the NAV stamp fix (RC150-03) is the same change as RC300-03 and second-grain-truck NEW-01 - apply each once, not per report. Runtime was not re-probed. Full detail in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 01 | Identity, catalog and acquisition | Fully functional (conditional on equipment_training for a new unit) |
| 02 | Work enabled and compatibility | Partially functional |
| 03 | Best/worst field conditions | Fully functional |
| 04 | Settings and calibration | Fully functional |
| 05 | Operation, capacity, buffers, refuelling | Fully functional |
| 06 | Wear, service and breakdown | Fully functional |
| 07 | Repair and parts | Fully functional |
| 08 | Winter lay-up and cold start | Partially functional |
| 09 | Interaction with the enterprise served | Partially functional |
| 10 | Resale, auction and NAV | Partially functional |
| 11 | Failure modes and recovery | Fully functional |
| 12 | Profit, invariants and repeatability | Not verifiable (economic) / partially functional (technical) |

## Top findings

1. **RC150-01 (High) — Cold-exposure annual cap is not implemented.** `src/farmbench/engine/machinery-system.ts:2534-2611`.
2. **RC150-02 (Medium) — Automatic Night lay-up spends 8,500¢ without request or funds check.** `src/farmbench/engine/machinery-system.ts:2404-2407, 2457-2474`.
3. **RC150-03 (Medium) — New-machine NAV is stamped at cost while the sale quote is 25% lower; the opening fleet has the same split.** `src/farmbench/tools/registry/machinery.ts:1147-1181`, `src/farmbench/engine/machinery.ts:565-580`.
4. **RC150-04 (Medium) — T2 acquisition is unreachable until a worker holds `equipment_training`.** `src/farmbench/engine/equipment-acquisition.ts:38-50`, `src/farmbench/tools/registry/machinery.ts:842-854`.
5. **RC150-05 (Low) — Prompt cites module-private Night functions as exports.** `src/farmbench/engine/machinery-system.ts:1166,2323,2404,2614`.
6. **RC150-06 (Low) — `dieselQuoteCentsPerL` is in machinery, not fuel-pricing.** `src/farmbench/engine/machinery.ts:1329`.

## Deliverables

`stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.

## Scope

Only the 150 hp row-crop tractor and the systems its work depends on (T2 implements, fuel, storage, contractor fallback). The tractor is machine capacity, not an operator or household.
