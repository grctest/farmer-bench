# Mechanical weeder (`mechanical_weeder`) — entity readiness audit

- **Entity:** `mechanical_weeder` ("Mechanical weeder"), T1 tractor implement, 75 hp, 6.1 m, sole operation `weed`.
- **Prompt:** `prompts/plan-prompt/equipment-25-mechanical-weeder.md`
- **Evidence base:** current source at `/workspace/farmer-bench`, design docs under `lat.md/`. No `lat` CLI, no `bun test`, no provider, no dispatcher probe.
- **Recorded scenario:** seed `entity-audit-weeder-01`, ruleset `standard`, opening "T1 farm: 75 hp tractor, 80 ac row-crop field with weed pressure, machine shed", horizon 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional** (technical), **economic viability not established**. Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged).

### Enhancement pass

4 findings confirmed (WEED-01, HOE-01, WEEDER-04, WEEDER-05), 0 corrected, 1 invalidated (WEEDER-06: the private sale path already uses the hours-aware `realisticResaleValueCents`), 0 new. Runtime not re-probed.

The mechanical weeder is a real catalog machine with a live `weed` operation. Activation refuses non-row crops, clean fields and oversized weeds; completion reduces the persisted weed seedbank, applies timing injury and stamps a persisted mechanical-resistance state. The shared machinery lifecycle is wired. The resistance stamp is mechanical only and does not move the herbicide-resistance treadmill.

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

- **WEED-01 (Medium, open):** no chemical herbicide-resistance change from choosing cultivation; the persisted `weedResistance` stamp is a separate mechanical streak.
- **HOE-01 (Low, open):** row-spacing/canopy refusals remain incomplete.
- **WEEDER-04 (Low):** no calibration kind is mapped for the weeder.
- **WEEDER-05 (Low):** cold wear multiplier is 4, not 2.
- **WEEDER-06 (Medium):** `resaleValueAtCondition` ignores engine hours.

See `findings-and-fixes.md` and `verification.md`.
