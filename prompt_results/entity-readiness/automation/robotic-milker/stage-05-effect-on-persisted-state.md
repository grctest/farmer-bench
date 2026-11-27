# Stage 5 — Effect on persisted state (stamp-only)

**Verdict: Mostly functional — honest stamp-only seam, no milk minted.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `autoMilking` stamps `missedMilkings:0`, `lastMilkDay`, `lastMilkYear` only | `src/farmbench/engine/automation-effects.ts:215-247` | source-verified |
| No milk lot created; gated `collect` path is the milk authority | `automation-effects.ts:240-244` note | source-verified |
| `missedMilkings`/`lastMilkDay` consumed by `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts:809`, `:821`, `:1397` | source-verified |
| `applyAutomationEffect('robotic_milker')` branch | `automation-effects.ts:518-519` | source-verified |

## Full trace

- **Public tool / exact schema.** Effect is internal Night; no caller milk quantity.
- **Handler.** `scopedHerds` filters to `dairy_cow`; stamps reset missed sessions and record last milk day/year; emits `AUTOMATION_MILKING_DONE` note explaining the collect requirement.
- **Night caller.** `executeAutomationAsset`.
- **State + invariants.** `herd.missedMilkings`, `lastMilkDay`, `lastMilkYear` bounded; downstream tick reads them.
- **Observation / alert.** Status/notes disclose the stamp-only seam.
- **Ledger / NAV.** No cash or milk lot from the automation; milk value only via collect/settle.
- **Exact source symbols.** `autoMilking` `automation-effects.ts:215`; `applyAutomationEffect` `:507`; tick consumer `livestock-tick.ts:809`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- RM-02 (Medium): an 18,000,000¢ asset that only stamps a clock does not itself create saleable milk; the brief should state this explicitly rather than implying direct production.
- Downstream read exists, so the stamp is consequential (missed-milking yield factor), not cosmetic.
