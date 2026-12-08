# Row-crop tractor (300 hp) — entity readiness audit

- Entity: `row_crop_tractor_300` machine "Row-crop tractor (300 hp)"
- Prompt: `prompts/plan-prompt/equipment-03-row-crop-tractor-300.md`
- Repo root: `/workspace/farmer-bench`
- Evidence base: direct source and catalog reads; `lat.md` as design intent. No test run, check chain, model provider or dispatcher probe.
- Persona record for arithmetic: seed `1`, ruleset `standard`, opening scenario `realism`, horizon 365 days. No run executed.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged after the enhancement pass).

- **Technical support:** the catalog row, T3 certification gate, 21-day lead with horizon guard, delivery gating, wear, fuel, service, breakdown, repair, lay-up, cold-start refusal, sale and auction are wired. The machine is genuinely absent from the starting fleet. Gaps: the cold-exposure annual cap is absent, the Night lay-up spends without request, NAV at mint exceeds the sale quote, over-power pairing is unwarned, and the 21-day lead plus T3 certification make reachability a real scheduling constraint.
- **Economic viability:** **not established.** No fixed-seed run. This is a 160,000¢-class machine with 26 L/h burn and 332,000¢ services per 100 h.

## Enhancement pass (2026-12-08)

Every finding re-derived from current source: **8 confirmed / 0 corrected / 0 invalidated / 0 new**. Line drift was noted where it occurred (cold-exposure function now ends at `machinery-system.ts:2611`; power gate is `machinery.ts:896-910`), and the stage-12 used-unit paper loss was corrected to ~3,480,000¢ (~59%), because the 0.75 haircut applies after the hours/age factor. Cross-report collisions: the cold-exposure cap fix (RC300-01) is the same change as RC150-01, RH-05 and S2-F05, and the NAV stamp fix (RC300-03) is the same change as RC150-03 and second-grain-truck NEW-01 - apply each once, not per report. Runtime was not re-probed. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 01 | Identity, catalog and acquisition | Fully functional (conditional on T3 certification; 21-day lead) |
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

1. **RC300-01 (High) — Cold-exposure annual cap is not implemented.** `src/farmbench/engine/machinery-system.ts:2534-2611`.
2. **RC300-02 (Medium) — Automatic Night lay-up spends 8,500¢ without request or funds check.** `src/farmbench/engine/machinery-system.ts:2404-2407, 2457-2474`.
3. **RC300-03 (Medium) — New-machine NAV is stamped at cost while the sale quote is 25% lower.** `src/farmbench/tools/registry/machinery.ts:1147-1181`, `src/farmbench/engine/machinery.ts:565-580`.
4. **RC300-04 (Medium) — T3 acquisition is unreachable until a worker holds `equipment_training`, and the 21-day lead is refused late in the year.** `src/farmbench/engine/equipment-acquisition.ts:38-50`, `src/farmbench/tools/registry/machinery.ts:959-974`.
5. **RC300-05 (Low) — Over-power implement pairing accepted without warning.** `src/farmbench/engine/machinery.ts:896-910`.
6. **RC300-06 (Low) — Prompt cites module-private Night functions as exports.** `src/farmbench/engine/machinery-system.ts:1166,2323,2404,2614`.

## Deliverables

`stage-01-…` through `stage-12-…`, `findings-and-fixes.md`, `verification.md`.

## Scope

Only the 300 hp row-crop tractor and the systems its work depends on. It is machine capacity, not an operator or household.
