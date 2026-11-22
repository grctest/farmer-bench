# Stage 6 — Recovery

Does the irrigation system work again after a burst, or stay broken for the season? **It never stops working.** There is no broken-state flag, no disablement, and no repair tool — the "repair" is purely the automatic Night billing in Stage 5. Recovery is therefore trivial and somewhat hollow: the consequence of neglect is a fee, not a loss of function.

## What works

- The burst branch appends a notice and a `burstRepairs` entry only (`agronomy.ts:674-689`); the resulting state spread at `:1230-1250` contains no field-level `burst`, `irrigationBroken` or `disabledUntil` marker. `src/farmbench/engine/state/field-state.ts:153-155` defines `winterisedYearIndex`, `winterisedDay` and `pivotUniformityPct`, but no burst/broken field.
- Irrigation feasibility and settlement are unaffected by a past burst: `checkIrrigationFeasibility` (`water-rights.ts:298-378`) and `applyIrrigateCompletion` (`:778-995`) consult only water rights, well capacity, field water and uniformity — never a burst record. A field can irrigate on the very next morning after a burst Night.
- Close-out remains available all season: `winterise_irrigation` is phase `M/A/E` with no day guard (`tools/registry/field-work.ts:304-315`), and `createWinteriseIrrigationWorkOrder` still stamps the field (`registry-work-orders.ts:1365-1388`). A late close-out stops *future* bursts (the dedup notice is per year, so further bursts in the same year are already impossible) but does not refund the charge.
- Once the field is stamped, `winterisationStatus` reports `winterised:true` and `burstPipeOutcome` returns `failed:false` on subsequent Nights (`water-rights.ts:547-585`); the freeze cannot charge twice.
- The companion frost-protection loop does restore *crop* function after a protected night: `advanceWaterOpsNight` writes `frostGuardSurvivalFactor` / `frostGuardOrdinal` (`water-operations.ts:168-213`) and agronomy reads them in the frost kill gate (`agronomy.ts:1035-1053`). That is a real recovery mechanic, but for crops, not pipes. [[lat.md/land-water#Water operations]]

## What is broken or missing for an AI agent

- **F-05 (medium) — the "burst pipe" has no physical consequence or repair action.** The tool description promises a "burst-pipe/pump failure and repair cost" (`field-work.ts:311-312`); source delivers only a cost. There is no `repair_burst_pipe` tool, no downtime, no well/pump condition loss, no `failedInfrastructureKinds` entry (`infrastructure-assets.ts`) and no scheduling penalty. The persona's "deal with burst pipes and repair costs when it misses" collapses to "pay an invoice".
- Because nothing breaks, there is nothing for the agent to *do* in the recovery stage — no action to expose, reach or settle. A post-burst agent has no diagnosis step, no parts/labour decision, and no verification read; it can only observe the cash drop.
- The once-per-year notice id (`agronomy.ts:674`, `NOTICE-BURST-PIPE-<field>-<year>`) also means repeated late freezes in the same year cannot escalate damage — the mechanic saturates immediately. That is safe for determinism but removes any escalation an agent could mitigate.
- The dead `resolveNightEmergency` helper models "burst pipe waits for morning" with stock/product loss and a bond/overtime decision (`labour-management.ts:240-298`), which is exactly the missing recovery gameplay — but it has no caller (Stage 5, F-06).
- No observation signal distinguishes "burst happened and was paid" from "nothing happened" beyond a generic notice and a ledger line (Stage 1).

## How to fix

- Decide the intended contract explicitly: if the burst is only an economic penalty, document it as such everywhere (tool description, [[lat.md/land-water#Irrigation hazards and frost]]) and rename the notice to `WINTERISATION_BURST_FEE`; drop "failure" language.
- If a real failure is intended, add bounded state (`burstUntilDay` / `pumpConditionPenalty` on `FieldState`, `field-state.ts:153-155`) set by the Night tick, make `checkIrrigationFeasibility` (`water-rights.ts:298-378`) refuse irrigation while it is active, and expose a priced `repair_burst_pipe` action that clears it and posts the same 65,000¢ through the ledger. Wire `resolveNightEmergency` (`labour-management.ts:246-298`) as the optional on-call path with an engine-derived repair bill.
- Surface `burstRepairCents`, `burstFields` and `winterisationStanding` in `buildObservation` / `get_water_status` so the agent can verify that recovery (payment + close-out) actually landed.
- Add a seeded test that a burst field cannot irrigate until repaired (if the physical-failure contract is chosen), and that a winterised arm pays zero repair cents across the full 365-day year.

## Evidence

Source-verified: `agronomy.ts:674-689,1207-1250`; `state/field-state.ts:153-155`; `water-rights.ts:298-378,547-585,778-995`; `tools/registry/field-work.ts:304-315`; `tools/registry-work-orders.ts:1365-1388`; `water-operations.ts:168-213`; `agronomy.ts:1035-1053`; `labour-management.ts:240-298`; [[lat.md/state-seams#Field and records]], [[lat.md/land-water#Water operations]]. Runtime probe unavailable (environment EIO), see folder README.
