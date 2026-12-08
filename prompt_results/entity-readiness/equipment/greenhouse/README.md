# Greenhouse entity readiness audit

- **Entity**: `greenhouse` protected-cultivation seam ("Greenhouse").
- **Prompt**: `prompts/plan-prompt/equipment-38-greenhouse.md`.
- **Repo**: `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
- **Evidence base**: direct source reads and grep of the current tree on 2026-12-07; design intent from `lat.md/` names cited in the prompt. No runtime probe was authorised or performed.
- **Persona parameters recorded for any future probe**: seed fixed by caller, default ruleset, opening scenario "one protected field with a built greenhouse", horizon 365 days. No seed was run in this audit.

## Overall verdict

**Partially functional.**

- **Technical support**: the climate seam, nightly progression, disease pressure, scouting, beneficial releases, controller faults/service, storm/flood exposure of the protected structure, repair and resale are all wired through live callers. Gaps are the unmodelled greenhouse water draw, silently-free energy when cash is short, and a status-vs-settlement disease-factor mismatch.
- **Economic viability**: **Not verifiable from source.** The audit can show the cost channels (capital, nightly energy, scouting, service) and the yield/quality multipliers exist, but a fixed-seed 365-day run was not performed, so no profitability claim is made.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and acquisition | Pass |
| 2 | Capability and compatibility | Pass |
| 3 | Best and worst conditions | Partial |
| 4 | Settings and calibration | Partial |
| 5 | Operation and capacity | Partial |
| 6 | Wear, service and breakdown | Pass |
| 7 | Repair and parts | Pass |
| 8 | Winter, cold and storm exposure | Partial |
| 9 | Interaction with crops, livestock and storage | Pass |
| 10 | Resale, auction and NAV | Pass |
| 11 | Failure modes and recovery | Partial |
| 12 | Profit, invariants and repeatability | Not verified |

Gate legend used in every stage doc: Pass / Partial / Fail / Not verified. "Not verified" means source-only evidence cannot establish the gate (usually runtime).

## Top findings

1. **GH-H1 (High)** - The greenhouse climate loop charges **energy only**; no greenhouse irrigation water is drawn from persisted water and there is no water debit in `advanceGreenhouseNight` (`src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`). The prompt's stage-5 water trace through `waterSystemStatus` has no greenhouse caller.
2. **GH-M1 (Medium)** - Nightly energy (and the scouting fee) is silently skipped when `state.finance.cashCents` is below the charge (`chargeGreenhouseEnergy` returns state unchanged), while the climate still advances free of charge.
3. **GH-M2 (Medium)** - The `manage_greenhouse action=status` disease factor uses `greenhouseDiseaseFactorForDay` while harvest settlement uses `greenhouseSettlementDiseaseFactor` (degree-hour/cold-night term). The two disagree; this is the documented G2-02 caveat.
4. **GH-M3 (Medium)** - Scouting and beneficial releases consume no owner/worker hours and create no work order; they are direct state mutations with a cooldown/duplicate gate only.
5. **GH-M4 (Medium)** - No bench/transplant capacity limit exists in the climate seam; capacity is enforced only by the separate transplant subsystem.

## Enhancement pass

Verdict unchanged (Partially functional; economic viability not verifiable). Re-verified: 7
confirmed (GH-H1, GH-M1, GH-M2, GH-M3, GH-M4, GH-L1, GH-L2), 0 corrected, 0 invalidated, 0 new.
No runtime probe was performed.

## Files written

- `README.md`
- `stage-01-identity-catalog-acquisition.md` ... `stage-12-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
