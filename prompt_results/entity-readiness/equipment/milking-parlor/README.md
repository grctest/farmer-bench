# Milking parlor entity readiness audit

- **Entity**: `milking_parlor` machine ("Milking parlor (6-stall)").
- **Prompt**: `prompts/plan-prompt/equipment-12-milking-parlor.md`.
- **Repo**: `/workspace/farmer-bench`.
- **Evidence base**: direct source reads and grep of the current tree on 2026-12-07. No runtime probe, no `bun test`, no live provider.
- **Persona parameters recorded for any future probe**: fixed seed, default ruleset, opening scenario "one dairy herd + a bought parlor + a bulk tank", horizon 365 days. No seed was run.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged; a new Critical capacity finding was added).

### Enhancement pass

5 findings confirmed (MP-M1, MP-M2, MP-L1, MP-L2, MP-L3), 0 corrected, 0 invalidated, 1 new (NEW-01: the parlor session counter never releases, capping a herd at 6 milked cows per day). Runtime not re-probed.

- **Technical support**: catalog identity and prices, buy/lease, the dairy parlor prerequisite, stall/session capacity, worker specialty and hours, parlor-condition yield factor, calibration debit, mastitis/SCC/withdrawal/tank gates, per-cow milk persistence, wear/breakdown/repair, lay-up and auction are wired. Gaps are the missing consolidated parlour-crew observation, no frozen-water/icy-approach gate for winter milking, and prompt drift about the housing cap and milking hours.
- **Economic viability**: **Not verifiable from source.** No 365-day run was performed.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and acquisition | Pass |
| 2 | Work enabled and compatibility | Pass |
| 3 | Best and worst conditions | Partial |
| 4 | Settings, hygiene and calibration | Pass |
| 5 | Operation, capacity and scheduling | Pass |
| 6 | Wear, service and breakdown | Pass |
| 7 | Repair and parts | Pass |
| 8 | Winter lay-up and cold start | Partial |
| 9 | Interaction with the dairy enterprise | Pass |
| 10 | Resale, auction and NAV | Pass |
| 11 | Failure modes and recovery | Pass |
| 12 | Profit, invariants and repeatability | Not verified |

## Top findings

1. **MP-M1 (Medium)** - No consolidated parlour-crew observation; status exposes `parlorQualified` and per-herd fields but not the crew/session view (the prompt's MK-02 caveat).
2. **MP-M2 (Medium)** - Winter milking has no frozen water line or icy-approach gate; the parlor has no fuel tank, so `coldStartFailureRisk` is never applied to milking and only wear increases.
3. **MP-L1 (Low)** - The catalog capability is `construct`, but the real action is `manage_livestock action:collect product=milk`; no parlor work order exists.
4. **MP-L2 (Low)** - `PARLOR_HOURS_PER_40_COWS = 2.5` is per milking, so 40 cows at 2x consume 5 h/day, not the prompt's "2–3 h/day".
5. **MP-L3 (Low)** - The parlor imposes no housing cap; the housing cap belongs to the herd's housing facility.

## Files written

- `README.md`, 12 stage docs, `findings-and-fixes.md`, `verification.md`.
