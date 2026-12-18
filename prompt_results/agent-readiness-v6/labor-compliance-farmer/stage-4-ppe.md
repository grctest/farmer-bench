# Stage 4 — PPE

**Stage verdict: Partially functional.** `buy_ppe` is exposed, reachable, executes with integer quantities and cash checks, and PPE measurably reduces Night injury rolls through `ppeHazardFactor` → `safetyIncidentRate`/`ergonomicInjuryRate` in `rollInjury`. Two Medium defects remain: quantity above one unit per employed hand is paid for but inert (LC-2), and only the single strongest line contributes while the status readout does not say which line was applied (LC-3).

**Basis:** standard ruleset, default opening scenario, 365-day horizon; seed `42` historical lead only; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `buy_ppe` registered once, order 97, compliance domain, phase M/A/E | `tools/registry/compliance.ts#complianceToolEntries` (958–986) | source-verified | pass |
| Schema admits `ppeId`/`ppe_id` and `quantity`; handler reads both aliases | `input-schema-fallbacks.json#tools.buy_ppe`; `compliance.ts` (967–974) | source-verified | pass |
| Closed SKU set (`respirator`, `gloves`, `goggles`, `hearing`, `applicator_respirator`, `cut_gloves`, `fall_harness`), integer `quantity ≥ 1` | `engine/labour-compliance.ts#PPE_PROFILES` (133–165), `#buyPPE` (503–510) | source-verified | pass |
| 12-line cap bounds distinct lines; merging into an existing line stays allowed at cap | `buyPPE` (511–518); `MAX_PPE_LINES` (118) | source-verified | pass |
| Cash check and balanced `equipment`/`cash` posting; cash mirrored from ledger | `buyPPE` (519–539, 544–550); `ledger.ts#postLedgerEntry` (150–) | source-verified | pass (account class noted in LC-3 of prior lead) |
| `ppeHazardFactor` composed from allocated units / employed heads and clamped to [0.2,1] in the Night rate | `labour-compliance.ts#ppeHazardFactor` (185–205); `#usablePPEQuantity` (173–176); `engine/safety-system.ts#safetyIncidentRate` (7–18) | source-verified | pass |
| Actual injury caller: `rollInjury` reads `ppeStatus(state).factor` for both strain and general injury rolls | `engine/labor-system.ts#rollInjury` (245–309; PPE at 262, 266, 287); `safety-system.ts#ergonomicInjuryRate` (24–39), `#heatInjuryFactor` (73–76) | source-verified | pass |
| Machinery hazard also reads `ppeHazardFactor` | `lat.md/compliance-trade.md` (85); direct engine references to `ppeHazardFactor` | source-verified | pass (documentation + symbol) |
| Quantity above headcount is charged but inert | `buyPPE` (519 cost × full quantity); `usablePPEQuantity` (173–176) | source-verified | **LC-2** |
| Only the lowest-factor line contributes; no composition; `ppeStatus` does not disclose applied line | `ppeHazardFactor` (189–204); `ppeStatus` (232–251) | source-verified | **LC-3** |
| `safetyHazardRate` has no live engine/tool caller but is documented as the incident pricer | `engine/safety.ts#safetyHazardRate` (21–23); `engine/safety-system.ts#safetyIncidentRate` (7–18) | source-verified | noted (worker-safety persona finding WS-09; out of scope) |

## Complete trace

**Public tool / action + exact schema.** `buy_ppe`, `action:'buy_ppe'`, order 97, phase `M/A/E`; provider keys `['action','ppeId','ppe_id','quantity']`; handler `buyPPE(state, stringArgAny('ppeId','ppe_id'), numberArg('quantity',1), state.clock)`. Source-verified.

**Registration and availability predicate.** Single entry in `complianceToolEntries`; admitted by `TOOL_REGISTRY` (844–905) and `availableToolsForState` (1054–1088) with no domain prerequisite or placeholder flag. Source-verified.

**Handler.** `compliance.ts` 966–984: calls `buyPPE`, returning `OK` with `costCents`/`usefulQuantity` or the engine code with unchanged state and empty data (no rejection detail; historical lead LC-4 in an older revision, currently a Low item in the worker-safety line — not re-raised here as a separate finding). Source-verified.

**Engine mutation.** `extendedSystems.labourCompliance.ppe` stock line appended or merged; `ledger` `equipment` debit / `cash` credit; `finance.cashCents` from `accountBalanceCents`. Source-verified.

**Scheduler / Night caller.** PPE is consumed only as a read factor: `labor-system.ts#createLaborSystem.run` uses `ppeStatus(state).factor` via `rollInjury` on Night ticks (826–837), and `runNightDomainPasses` is called at 628/1174. No tool-level stock consumption exists. Source-verified.

**Persisted state and invariants.** `PPEStock {ppeId, quantity}` (96–99), `MAX_PPE_LINES` 12 (118); validated by `invariants-extra.ts` (408–437: known SKU, safe-integer quantity ≥ 0). Source-verified.

**Observation / alert.** `get_safety_status` publishes `ppeStock`, `ppe` allocation, `heatFactor`, `strainExposure` and `enablingTool:'buy_ppe'` (`observe.ts` 1456–1479); `get_labour_compliance_status` publishes `ppeAllocation` and `ppeHazardFactor` (`compliance.ts` 1007–1008); `get_profit_levers`/observation surfaces the `buy_ppe` lever (`profit-opportunities.ts` 411–414). Source-verified.

**Ledger / NAV settlement.** Purchase debits `equipment` (capital) and credits `cash`; both cash and equipment are NAV inputs via `computeNav` (1032), so NAV is balanced at purchase, but the cost never reaches an expense account and stock is never consumed (economic-accounting weakness noted under LC-3 family). Source-verified.

**Exact source symbols (index).** `tools/registry/compliance.ts#complianceToolEntries`; `engine/labour-compliance.ts#PPE_PROFILES#usablePPEQuantity#ppeHazardFactor#ppeStatus#buyPPE`; `engine/labor-system.ts#rollInjury`; `engine/safety-system.ts#safetyIncidentRate#ergonomicInjuryRate#heatInjuryFactor`; `engine/state/invariants-extra.ts`.

**Evidence class:** **source-verified**; no runtime injury-roll delta was probed.
