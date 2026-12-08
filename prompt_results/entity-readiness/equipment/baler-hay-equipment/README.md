# Baler + hay equipment (`baler_hay_equipment`) — entity readiness audit

- **Entity:** `baler_hay_equipment` ("Baler + hay equipment"), baler T1 implement, 75 hp, 1.5 m, `bale_straw` + `bale_forage`.
- **Prompt:** `prompts/plan-prompt/equipment-20-baler-hay-equipment.md`
- **Evidence base:** current source tree at `/workspace/farmer-bench` (direct reads + grep), design docs under `lat.md/` (machinery-labor, crops, crop-operations, forage/livestock, scheduler, tool-plumbing, invariants, state-model, scoring). No `lat` CLI, no `bun test`, no live model, no dispatcher probe.
- **Recorded scenario:** seed `entity-audit-baler-01`, ruleset `standard`, opening scenario "T1 farm: 75 hp utility tractor, one 80 ac alfalfa field, barn storage, machine shed", horizon 365 days (year 2 for persistence). Runtime behaviour is **not re-probed**; every claim below is source-derived or a committed artifact.

## Overall verdict

**Partially functional** (technical support), **economic viability not established** (no runtime run; catalog prices are `estimate`/`low`).

The baler is a real catalog machine with two distinct bale operations. Forage baling settles moisture-derived lots into storage with combustion risk, and straw baling converts residue to bedding. The shared machinery lifecycle (buy/lease, wear, fuel, service, repair, lay-up, auction, NAV) is wired for it. The bale-quality/calibration seam is mis-bound to the tractor, custom baling is recorded-only, and a wet windrow can consume fuel/wear before the bale is refused.

## Enhancement pass

**Verdict:** Partially functional -> Partially functional (unchanged; BALER-01 and BALER-03 remain High).

Counts: **5 confirmed / 1 corrected / 2 invalidated / 1 new**. Re-derived from current source: BALER-04 is now Low (a blocked bale refunds fuel/wear cash via `reverseWorkOrderCosts`; condition wear persists); BALER-05 and BALER-07 are invalidated (private sale is hours-aware; Night lay-up does post the 8,500¢). New: NEW-01 (Low) - Night lay-up charges without the tool's cash guard. No runtime probe was performed.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and acquisition | Pass |
| 2 | Work enabled and compatibility | Pass (partial: no pre-flight windrow gate) |
| 3 | Best and worst field conditions | Partial |
| 4 | Settings, moisture and calibration | Fail (calibration seam mis-bound) |
| 5 | Operation, capacity, buffers and refuel | Partial |
| 6 | Wear, service and breakdown | Pass |
| 7 | Repair and parts | Pass (prompt drift on downtime maths) |
| 8 | Winter lay-up and cold start | Partial |
| 9 | Interaction with the forage enterprise | Partial |
| 10 | Resale, auction and NAV | Partial |
| 11 | Failure modes and recovery | Partial |
| 12 | Profit, invariants and repeatability | Not verifiable (no runtime) |

## Top findings

- **BALER-01 (High):** bale calibration/quality lookup binds the tractor, not the baler; the machinery-system notice-path lot id never matches.
- **BALER-02 (Medium):** bale quality is priced from the power unit's condition.
- **BALER-03 (High):** custom baling contractor is recorded-only and moves no forage.
- **BALER-04 (Medium):** a wet windrow bale order burns tractor fuel and baler wear before settlement refuses it.
- **[INVALIDATED] BALER-05 (Medium):** `resaleValueAtCondition` ignores engine hours - the sale quote now routes through the hours-aware `realisticResaleValueCents`.
- **BALER-06 (Low):** cold wear multiplier is 4 (not 2), repair express/yard both shave a day, and several cited machinery-system helpers are module-private.

See `findings-and-fixes.md` for exact locations and regression scenarios, and `verification.md` for evidence classes and unverified claims.
