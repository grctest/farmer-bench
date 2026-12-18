# Stage 7 — Decision

**Question:** does reweighted advice change a real `plant_field` or `spray_field` work order, or a `get_field_status`-visible decision at `--seed 1`?

**Verdict: BROKEN — no work-order or field-status path reads advice, standing, or the weight.**

## Documented intent

- Prompt §3/§4: a live trust-weighted advice signal must change the recommendation the agent acts on and alter a `get_field_status`-visible decision, not just a string.
- `lat.md/engine-support.md:9`: "None of these helpers decides field work for the agent; they plan, price or report the work the scheduler already chose." (This documents the current advisory-only design, which fails the lens.)

## Source reality (source-verified)

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` → `plant_field.invoke` (303–364) derives its decision from field state, perennial blocks, `carryoverPlantBackDays`, catalog/seed inventory and work-window/resource gates, then calls `createPlantingWorkOrder`. No advice/standing input.
- `spray_field.invoke` (382+) derives from `closedWindowBlock`, product inventory, certifications, `sprayDriftDecision`/`driftComplaintRisk`, weather and label gates. No advice/standing input.
- Grep of `tools/registry/field-work.ts` shows no `advisorAdvice`, `standingWeight`, `appliedWeighting` or `STANDING_WEIGHT`.
- `src/farmbench/tools/registry/observability.ts#get_field_status` (498) has no standing/advice/weight reader; its only "standing" hits are standing-crop agronomy helpers (`standingHarvestDelayDays`, 407/994) and `get_replant_advice` (2734), neither related to advisor standing.
- Tool results are returned to the agent as data; the engine does not feed a prior `get_advice` payload back into a later `plant_field`/`spray_field` call automatically. There is no `apply_advice`/`adviceReadId`-consuming decision tool for the farm band (the only `adviceReadId` consumers buy equipment or read signals/staleness).

## Live-caller chain (including callers)

- agent → `get_advice` → `advisorAdvice` (`info-advice.ts:384`) → `appliedWeighting` echo (399/735) → **terminal** (UI `journal-panel.tsx:501` / test). No tool dispatcher route consumes it.
- agent → `plant_field`/`spray_field` → `createPlantingWorkOrder`/spray settlement → scheduler/work orders. **No upstream advice edge.**

## Runtime probe

Per operator instruction, no fixed-seed dispatcher probe was run; no `--seed 1` tool sequence was replayed. The no-edge conclusion is static (grep of symbol references and the two invoke bodies above).

## What works / what is broken

- Works: `plant_field`/`spray_field` are real, gated state mutations with settlement — they are functional work orders.
- Broken: the standing-weighted advice has no path to them. A band change cannot alter a field operation or a `get_field_status` readout.

## How to fix

Add an explicit decision tool in `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (e.g. `apply_advice {adviceReadId, fieldId, action}`) that resolves the staged read, multiplies a server-owned decision term by `standingWeight`, and emits a `plant_field`/`spray_field` work order under the same gates as the direct tools. Publish the consumed weight and its effect in `get_field_status` (`observability.ts:498`) so the band change is observable there.

See [F1](../findings-and-fixes.md#f1--high-standing-weight-never-changes-advice-a-decision-or-a-settlement) and [F4](../findings-and-fixes.md#f4--low-standing-band-disconnected-from-the-live-reputationterms-system).
