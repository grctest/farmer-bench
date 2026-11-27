# Stage 8 — Interaction with the enterprise it serves

**Verdict: Mostly functional.** Control Night inert; the stamp is consumed by the dairy tick, but no milk is minted. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Control Night with no asset/power/herd changes no state | `runNightAutomations` guards `automation.ts:374-640` | source-verified |
| Milker stamps `missedMilkings:0`/`lastMilkDay` | `automation-effects.ts:226-246` | source-verified |
| Downstream tick consumes stamp | `livestock-tick.ts:809`, `:821`, `:1397` | source-verified |
| Gated collect path produces graded milk | `dairy-operations.ts:659-682`, `livestock-cohorts.ts:970-1049` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_dairy action=collect`, `husbandry_task action=milking`.
- **Handler.** `autoMilking` clears missed sessions so Night yield is not docked; actual milk still requires the collect path with withdrawal/SCC/tank gates.
- **Night caller.** `runNightAutomations` then `advanceHerdForTick`.
- **State + invariants.** Herd milk/stamp fields bounded.
- **Observation / alert.** `AUTOMATION_MILKING_DONE` note names the collect requirement.
- **Ledger / NAV.** Milk cash only from graded collect/settle.
- **Exact source symbols.** `autoMilking` `automation-effects.ts:215`; `dairyPerCow` `livestock-cohorts.ts:970`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Failed/unpowered milker leaves the herd silently unserved? At source, missed sessions accrue in the tick (`livestock-tick.ts:824-832`) and observation can disclose it, so not silent. Pass.
- RM-02 caveat: stamp-only effect limits the asset's direct economic claim.
