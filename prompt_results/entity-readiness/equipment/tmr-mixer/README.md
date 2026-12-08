# TMR mixer wagon entity readiness audit

- **Entity**: `tmr_mixer` machine ("TMR mixer wagon").
- **Prompt**: `prompts/plan-prompt/equipment-11-tmr-mixer.md`.
- **Repo**: `/workspace/farmer-bench`.
- **Evidence base**: direct source reads and grep of the current tree on 2026-12-07. No runtime probe, no `bun test`, no live provider.
- **Persona parameters recorded for any future probe**: fixed seed, default ruleset, opening scenario "one dairy herd + feed lots + a bought wagon", horizon 365 days. No seed was run.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially
functional -> Partially functional)

- **Technical support**: catalog identity and prices, buy/lease, `mix_tmr` with component validation and share bounds, pad/feed-condition gates, fuel and wear, calibration debit, ration lot persistence and the ration-to-milk path are wired. The main defect is that mixing alone stamps the dairy top-dress, so the 10% milk boost is granted without feeding the ration and again when it is fed.
- **Economic viability**: **Not verifiable from source.** No 365-day run was performed.

### Enhancement pass

Re-verified against current source: confirmed 5, corrected 0, invalidated 0,
new 0. The catalog row (`equipment.json:918-943`) still matches
3,500,000/1,800,000/78,000, 7-day lead, `construct`; TMR-H1 is exact at
`inputs.ts:1141-1155` and `livestock-tick-helpers.ts:527-532` (wording tightened:
the window is granted twice, the 1.1x does not stack); TMR-M1/M2/M3 hold, with
TMR-M3's fix retargeted to the produced ration lot. Runtime not re-probed.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and acquisition | Pass |
| 2 | Work enabled and compatibility | Partial |
| 3 | Best and worst yard conditions | Pass |
| 4 | Settings, ration formulation and calibration | Pass |
| 5 | Operation, capacity, buffers and refuel | Partial |
| 6 | Wear, service and breakdown | Pass |
| 7 | Repair and parts | Pass |
| 8 | Winter lay-up and cold start | Pass |
| 9 | Interaction with the dairy enterprise | Partial |
| 10 | Resale, auction and NAV | Pass |
| 11 | Failure modes and recovery | Pass |
| 12 | Profit, invariants and repeatability | Not verified |

## Top findings

1. **TMR-H1 (High)** - `mix_tmr` stamps `fedTMRUntilDay` on the dairy herd at mix time, and feeding the mixed lot stamps it again; the 1.1x milk multiplier is therefore granted without consuming the ration and twice over (`src/farmbench/tools/registry/inputs.ts` mix_tmr herd block; `src/farmbench/engine/livestock-tick-helpers.ts:527-531`; `src/farmbench/tools/livestock/registry-livestock.ts:912-971`).
2. **TMR-M1 (Medium)** - No catalog tank; `TMR_DEFAULT_TANK_CAPACITY_L = 100` is hardcoded in `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:127`). This is the prompt's "tmr-tank" caveat.
3. **TMR-M2 (Medium)** - No batch capacity limit: `mix_tmr` accepts any total kg.
4. **TMR-M3 (Medium)** - Feed buffers are read directly from inventory lots; `storageCapacityAvailable` is not used in the mixing path.
5. **TMR-L1 (Low)** - The catalog capability is `construct`, but the real action is `mix_tmr` (domain `inputs`); `scheduler/capacity.ts` explicitly treats the TMR wagon as a yard-construction machine.

## Files written

- `README.md`, 12 stage docs, `findings-and-fixes.md`, `verification.md`.
