# Utility tractor (75 hp) — entity readiness audit

- Entity: `utility_tractor_75` machine "Utility tractor (75 hp)"
- Prompt: `prompts/plan-prompt/equipment-01-utility-tractor-75.md` (FarmBench individual-entity audit)
- Repo root: `/workspace/farmer-bench`
- Evidence base: direct reads of current `src/farmbench` source and `src/farmbench/catalog/data/equipment.json`; `lat.md` used as design intent only. No `bun test`, no check chain, no live model provider, no dispatcher probe (not authorised).
- Fixed persona record for any arithmetic (original audit): seed `1`, ruleset `standard`, opening scenario `realism` starting farm, horizon 365 days. The enhancement pass records the brief's fixed setup instead: seed `42`, current ruleset, `standard diversified farm`, 365 days. No fixed-seed run was executed in either pass; all conclusions are source-derived.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

### Enhancement pass

Re-verified every finding against current source (runtime not re-probed; fixed setup seed 42, current ruleset, "standard diversified farm", 365 days). Counts: **8 confirmed / 0 corrected / 0 invalidated / 0 new**. UT-08's tool-description line moved from `hire-contractor.ts:193` to `:199`; all other cited symbols still resolve at or near their original lines. No verdict change.

- **Technical support:** the tractor's catalog identity, acquisition, wear, fuel, grounding, service, breakdown, repair, lay-up, cold-start refusal, sale and auction paths are wired end to end in source. Material gaps remain: the annual cold-exposure cap described by the prompt is not implemented, the Night lay-up pass spends money without an agent request or cash gate, and over-power implement pairing is accepted silently.
- **Economic viability:** **not established.** Source arithmetic can price the machine, but no fixed-seed 365-day run was performed, and neither seed-1 nor generic reference profitability proves this entity profitable. The utility tractor is a $28,000-class capital item with a 7 L/h burn and a 25% resale haircut at mint.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 01 | Identity, catalog and acquisition | Fully functional |
| 02 | Work enabled and compatibility | Partially functional |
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

"Fully functional" here means every applicable gate (Exposed / Reachable / Executed / Effective / Observable / Settled / Repeatable) passes on source evidence; it does **not** claim runtime success.

## Top findings

1. **UT-01 (High) — Cold-exposure annual cap is not implemented.** `machineColdExposureLossPct` can charge up to 8% condition per freezing night, and `applyMachineColdExposure` only decays the loss with an unbounded counter; the prompt/design's "at most 6 exposures a year" cap has no source constant or guard. `src/farmbench/engine/machinery-system.ts:2534-2593`.
2. **UT-02 (Medium) — Automatic Night lay-up spends 8,500¢ per machine without a request or funds check.** `applyMachineLayUp` hard-codes `automatic = true`, ignores `layUpRequested`, and posts the charge through `applyEffects` with no cash guard. `src/farmbench/engine/machinery-system.ts:2404-2474`.
3. **UT-03 (Medium) — New-machine NAV is stamped at purchase cost while the sale quote is already 25% lower.** `buy_machine` stores `resaleValueCents: costCents` for a new unit, but `machineSaleQuoteCents` routes through `realisticResaleValueCents` with the 0.75 haircut; the first wear write steps NAV down by ~25%. `src/farmbench/tools/registry/machinery.ts:1147-1181`, `src/farmbench/engine/machinery.ts:541-580`.
4. **UT-04 (Low) — Over-power implement pairing is silently accepted.** `checkMachineConfigure` refuses only `powerHp < requiredPowerHp`; there is no over-tier/over-power warning. `src/farmbench/engine/machinery.ts:896-922`.
5. **UT-05 (Low) — Prompt cites module-private functions as exported symbols.** `applyMachineLayUp`, `runScheduledMaintenance`, `applyMachineOdometer` and `applyCalibrationConsequences` exist but are not exported. `src/farmbench/engine/machinery-system.ts:1166,2323,2404,2614`.
6. **UT-06 (Low) — `dieselQuoteCentsPerL` lives in machinery, not fuel-pricing.** Prompt drift only; capability present. `src/farmbench/engine/machinery.ts:1329`.

## Deliverables

- `stage-01-identity-acquisition.md` … `stage-12-profit-invariants.md`
- `findings-and-fixes.md`
- `verification.md`

## Scope

Only the 75-hp utility tractor and the systems its work depends on (T1 implements, fuel logistics, storage/handling, contractor fallback). Crops, households and off-farm enterprises are out of scope except where a tractor action depends on them.
