# Stone picker (`stone_picker`) — entity readiness audit

- **Entity:** `stone_picker` ("Stone picker"), T1 tractor implement, 75 hp, 2.4 m, 3 ac/h, sole operation `stone_pick`.
- **Prompt:** `prompts/plan-prompt/equipment-23-stone-picker.md`
- **Evidence base:** current source at `/workspace/farmer-bench`, design docs under `lat.md/`. No `lat` CLI, no `bun test`, no provider, no dispatcher probe.
- **Recorded scenario:** seed `entity-audit-stone-01`, ruleset `standard`, opening "T1 farm: 75 hp tractor, 80 ac potato field with stone load, machine shed", horizon 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional** (technical), **economic viability not established**.
(original verdict -> enhanced verdict: Partially functional -> Partially
functional)

The stone picker is a real catalog machine with one operation, and it uses the shared live machinery loop (acquisition, binding, 3 ac/h capacity, fuel, wear, service, repair, lay-up, auction, NAV). `stone_pick` removes one stone class and tramples a young stand. Stone load feeds a potato harvest-bruise overlay, but not the named `potatoBlightQuality`, and one pass removes one class regardless of acres.

### Enhancement pass

Re-verified against current source: confirmed 4, corrected 1, invalidated 1,
new 0. `equipment.json` still carries T1/75 hp/2.4 m/3 ac/h/`stone_pick` with
1,500,000/787,500/33,750 and lead 0. STONE-01 is downgraded to Low because
harvest grading does consume persisted stone truth; STONE-03's line moved to
`crop-operations.ts:1926` and also covers the zoned path; STONE-06 is
invalidated because private sale already prices hours through
`machineSaleQuoteCents`. Runtime not re-probed.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and discovery | Pass |
| 2 | Acquisition: cash, lease and used condition | Pass |
| 3 | Work enabled and compatibility | Pass |
| 4 | Best and worst field conditions | Pass |
| 5 | Settings, calibration | Partial |
| 6 | Operation, capacity, buffers and refuel | Pass |
| 7 | Wear, service and breakdown | Pass |
| 8 | Repair and parts | Pass (prompt drift) |
| 9 | Winter lay-up and cold start | Partial |
| 10 | Interaction with the crop and enterprise served | Partial |
| 11 | Resale, auction and NAV | Partial (resale ignores hours) |
| 12 | Failure modes and recovery | Pass |
| 13 | Profit, invariants and repeatability | Not verifiable |

## Top findings

- **STONE-01 (Medium -> Low, open):** stone load affects a potato bruise/dockage overlay, not `potatoBlightQuality`; harvest grading does consume it.
- **STONE-02 (Low):** the stone-ceiling gate treats an undefined `stoneLoad` as 0 and refuses, rather than skipping.
- **STONE-03 (Medium):** `stone_pick` removes exactly one stone class per pass irrespective of acres or passes (field and zoned paths).
- **STONE-04 (Low):** no calibration kind is mapped for `stone_picker`.
- **STONE-05 (Low):** cold wear multiplier is 4, not 2.
- **STONE-06 [INVALIDATED]:** private sale already includes engine hours via `machineSaleQuoteCents`.

See `findings-and-fixes.md` and `verification.md`.
