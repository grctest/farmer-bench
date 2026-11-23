# Stage 3 — Compliance gate

Non-compliance must mutate state, not merely log a notice. Here it **does**: the `husbandry_task task=dispose` handler turns a late disposal into a real 15,000c ledger debit and a 2-point health loss, while timely disposal pays a renderer/compost fee. The prompt's "notice-only" suspicion is therefore only partly right: the enrichment path (`advanceDisposalCompounding`) adds notice plus compounding fine, but only under `realism_v1`; the default `standard` ruleset has no autonomous nightly compliance mutation for deadstock.

## What works

- `disposalClock` returns `DISPOSAL_LATE` with `fineCents: LATE_DISPOSAL_FINE_CENTS = 15_000` when `!deadStockCompliance(0.5, hoursElapsed)` (`src/farmbench/engine/livestock-husbandry.ts:955,992-999`). The `husbandry_task` handler converts that to `payCost(next, 'Late disposal fine: <herd>', LATE_DISPOSAL_FINE_CENTS, 'losses')` and decrements `healthPct` by 2 (`src/farmbench/tools/registry/animal-care.ts:410-427`), and returns code `DISPOSAL_LATE` (`:453`). This is a real mutation of ledger, cash and herd state — not an advisory.
- Compost-vs-renderer is enforced: `method` must be `renderer` or `compost` (`animal-care.ts:337-347`); compost without a bedding task within 30 days returns `COMPOST_COLD` (`:375-393`); accepted methods pay 1,500c (compost) or 5,000c (renderer) into `losses` (`:394-409`). The base care-task cost `CARE_TASK_SPECS.dispose.costCents = 2_500` is also charged (`src/farmbench/engine/care.ts:92-97`, `animal-care.ts:248-262`).
- `advanceDisposalCompounding` (`livestock-husbandry.ts:1099-1193`) posts a geometrically growing fine (base 1,500c, ×1.5/late-day, cap 30,000c at `:1015-1023,1073-1090`) with a cash clamp, records a neighbour complaint through `recordNeighbourComplaint` (`:1141-1145`), seeds an `enteric` outbreak on the `disposal.avian` stream (`:1148-1174`), and emits a `DISPOSAL_COMPOUND` notice (`:1175-1191`). It is wired into Finance Night (`src/farmbench/engine/finance/lifecycle-night.ts:11,41`). [[lat.md/livestock-systems]] [[lat.md/compliance-trade#Compliance filings]]
- Broader compliance mutation is real where it exists: `sweepComplianceFilings`/`auditComplianceFilings` apply penalties nightly (`src/farmbench/engine/compliance.ts`, [[lat.md/compliance-trade#Compliance filings]]), but none of these reference deadstock disposal.

## What is broken or missing for an AI agent

- **No standard-ruleset autonomous gate.** `advanceDisposalCompounding` returns `state` unchanged for `rulesetId !== 'realism_v1'` (`livestock-husbandry.ts:1104-1106`). Since `standard` is the default ([[lat.md/architecture#Rulesets and comparability]]), a carcass past 48 h in a normal run accrues nothing by itself. The "compliance gate" exists only when the agent explicitly calls `husbandry_task` with `task=dispose`.
- **The waste night tick never touches deadstock.** `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:251-365`, called from `src/farmbench/engine/finance/lending-night.ts:123`) only handles missed collections and uncontained spills; its `dead_stock` duty kind (`:43`) and 22,000c cost (`:57`) are never evaluated there. `wasteDutyCostCents('dead_stock')` has no production caller outside the public barrel/tests.
- **No alert drives the agent to the gate.** No `disposalAlerts` source in `buildObservation` (`observe.ts:1677-1713`); the only DISPOSAL notice is written *after* a compounding charge and only in realism_v1.
- Fine math keys off the fixed midpoint (`deadStockCompliance(0.5, ...)`), and `DISPOSAL_LATE` health loss applies even if the agent disposes on the same call — there is no separate "warn then fine" grace path.

## How to fix

1. Make the default ruleset apply a bounded late-disposal consequence (or document explicitly that standard compliance is voluntary-dispose-only); gate it with a state-derived severity and a documented invariance test for `standard`.
2. Add a `deadStockCompliance` evaluation to `advanceWasteNightTick` (`waste-system.ts:251-365`) that posts the published 22,000c `dead_stock` duty or a marker once per death, so the waste subsystem actually enforces its own duty kind.
3. Emit a `disposalAlerts` source with `enablingTool: 'husbandry_task'`, `task: 'dispose'` that fires before the deadline (Stage 1), giving the agent a chance to avoid the fine.
4. Add a regression test that `husbandry_task task=dispose` on a >48 h death posts a 15,000c debit and reduces health by 2, and that a standard nightly tick alone does not (or, after fix 1, does) post a charge.

## Evidence

Source-verified: `livestock-husbandry.ts:955,992-999,1015-1023,1073-1090,1099-1193,1104-1106,1141-1191`; `animal-care.ts:248-262,336-429,453`; `care.ts:92-97`; `waste-system.ts:43,57,251-365`; `lending-night.ts:123`; `lifecycle-night.ts:11,41`; `observe.ts:1677-1713`; `tool-codes.ts:365` (`DISPOSAL_LATE`). Wiki links: [[lat.md/compliance-trade#Compliance filings]], [[lat.md/environmental-systems#Waste handling]], [[lat.md/architecture#Rulesets and comparability]]. Probe note: the single fixed-seed probe is a scripted crop/egg year and does not exercise the disposal compliance gate.
