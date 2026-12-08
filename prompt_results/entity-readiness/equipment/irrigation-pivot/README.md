# Irrigation pivot entity readiness audit

- **Entity**: `irrigation_pivot` machine ("Irrigation pivot (installed per field)").
- **Prompt**: `prompts/plan-prompt/equipment-10-irrigation-pivot.md`.
- **Repo**: `/workspace/farmer-bench`.
- **Evidence base**: direct source reads and grep of the current tree on 2026-12-07. No runtime probe, no `bun test`, no live provider.
- **Persona parameters recorded for any future probe**: fixed seed, default ruleset, opening scenario "one field with a water right and a bought pivot", horizon 365 days. No seed was run.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged).

## Enhancement pass

Re-verified against current source: 5 findings confirmed (IP-M1, IP-M2, IP-M3, IP-L1, IP-L2), 0 corrected, 0 invalidated, 0 new. Runtime not re-probed (no dispatcher probe authorised). Note: the top-finding IP-L2 summary above is stale; the canonical IP-L2 in `findings-and-fixes.md` is the advisory-only `waterStressFactor` drift.

- **Technical support**: catalog identity, purchase with 28-day lead, `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`, capability and field binding, soil/permit feasibility, water settlement, diesel and electricity posting, wear/service/breakdown, repair, field-level winterisation and burst-pipe consequence, resale/auction/NAV and invariants are all wired through live callers. Gaps are the field binding being optional until configured, the winterisation fee being charged at booking without a machine binding, and a cold-exposure cap that differs from the prompt.
- **Economic viability**: **Not verifiable from source.** No 365-day run was performed; the 12,000,000 c purchase with a 28-day lead and no used/lease path makes the economics sensitive to the yield recovered, which cannot be established without a run.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and acquisition | Pass |
| 2 | Work enabled and compatibility | Partial |
| 3 | Best and worst field conditions | Pass |
| 4 | Settings and calibration | Pass |
| 5 | Operation, capacity, buffers and refuelling | Pass |
| 6 | Wear, service and breakdown | Pass |
| 7 | Repair and parts | Pass |
| 8 | Winter lay-up and cold start | Partial |
| 9 | Interaction with the enterprise it serves | Pass |
| 10 | Resale, auction and NAV | Pass |
| 11 | Failure modes and recovery | Pass |
| 12 | Profit, invariants and repeatability | Not verified |

## Top findings

1. **IP-M1 (Medium)** - `winterise_irrigation` posts the 6,000 c fee at order creation before completion and without binding the pivot; the automatic machine lay-up can charge 8,500 c separately (`src/farmbench/tools/registry-work-orders.ts:2340-2370`, `src/farmbench/engine/machinery-system.ts:2404-2527`).
2. **IP-M2 (Medium)** - The "installed per field" constraint is only enforced once `installedFieldId` is stamped by `configure_machine`; a newly bought pivot with no stamp can run an irrigation order on any field (`src/farmbench/engine/scheduler/machine-capability.ts:334-350`).
3. **IP-M3 (Medium)** - Pumping posts both diesel (generic machinery fuel burn at 12 L/h) and electricity (irrigation settlement), two energy channels for one pass (`src/farmbench/engine/machinery-system.ts:380-425`, `src/farmbench/engine/water-rights.ts:1772-1779`).
4. **IP-L1 (Low)** - Cold exposure is a decaying per-night loss, not the prompt's hard "at most 6 exposures a year" cap (`src/farmbench/engine/machinery-system.ts:2555-2600`).
5. **IP-L2 (Low)** - The `winterise_irrigation` machine capability and the field-level winterisation are separate concepts; the tool description and the burst-pipe path are field-based (`src/farmbench/engine/water-rights.ts:927-1010`).

## Files written

- `README.md`
- `stage-01-identity-catalog-acquisition.md` ... `stage-12-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
