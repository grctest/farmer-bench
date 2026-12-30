# 06 — Force majeure

**Question:** does `claim_force_majeure` reject a claim without evidence and grant relief with it?

## Verdict

**Yes — the evidence gate blocks relief, caller booleans are ignored, and granted relief is priced at delivery.**

## Source path

- `file_force_majeure` (`src/farmbench/tools/registry/compliance.ts:880`) derives `zeroTicks = non-trafficable fields × 4` and `windowTicks = 4` from state (caller tick args are echoed as `ignoredArgs`), then calls `fileForceMajeureRecord` (`marketing-contracts.ts:268`). The writer refuses empty evidence, refuses zero zero-trafficability ticks (`forceMajeureEligible`, `programs.ts:43`), and re-checks `forceMajeureClaimStatus` before persisting `state.forceMajeure`.
- `claim_force_majeure` (`advanced-systems.ts:1996`) reads evidence only from state: `state.forceMajeure.filed`, a recorded `SAFETY_INSPECTION_DONE` notice / `safety_inspection_done:` marker, or `zeroTicks >= windowTicks`; caller `filed`/`inspectorSignoff`/`weatherRecord` booleans are echoed as `ignoredArgs` and never authorise relief.
- `forceMajeureClaimStatus` (`marketing-contracts.ts:1759`) returns `NOT_FILED`, `EVIDENCE_MISSING` or `ACT_OF_GOD`. A granted claim writes `relievedForwardTerms` (`marketing-contracts.ts:724`) with every settlement field zero.
- Relief is **not free**: `settleDueForwardContracts` (`marketing-contracts.ts:1175-1230`) posts `forceMajeureReconciliationCents` (12.5 c/bu) for each relieved contract on its delivery day and moves it to `settled`.

## Runtime evidence (seed 1, day 120)

| Step | Result |
|---|---|
| `claim_force_majeure {contractId, filed:true, inspectorSignoff:true, weatherRecord:true}` with nothing filed | **`CLAIM_DENIED`**, status `NOT_FILED`, `ignoredArgs: [filed, inspectorSignoff, weatherRecord]`, contract stays `open` (`### 5a`) |
| `file_force_majeure {evidence}` after a non-trafficable field | `OK`, `filed:true`, `zeroTicks:4`, `windowTicks:4`, `status:'ACT_OF_GOD'` (`### 5c`) |
| `claim_force_majeure {contractId}` with the record filed | `OK`, status `ACT_OF_GOD`, contract `relieved`, `deliveredQuantity: 0` (`### 5d`) |
| Delivery day 300 | `reconciliationCents: 1250` posted to cash, ledger `onceKey: FORCE-MAJEURE-RECON:FWD-0-120-0003`, status `settled` (`### 6`) |

Note on fixture: field trafficability is written only by the agronomy system. To exercise the filing tool in the fast seed-1 contract loop, the probe marked one field `trafficable: false` before calling `file_force_majeure`. The tool still derived its ticks from state and the public gate still ran.

## What is broken or missing for an AI agent

1. **The force-majeure record is global, never cleared and not scoped to a contract or event.** `fileForceMajeureRecord` writes `state.forceMajeure` (`marketing-contracts.ts:314`) and no code clears it. Once one record exists, `claim_force_majeure` will relieve **any** open forward-family contract for the rest of the run (one filing → unlimited relief, each costing only the 12.5 c/bu reconciliation instead of the cancel buyback). This is the strongest abuse path in the slice (finding F-03).
2. **A single non-trafficable field always clears the weather gate.** `file_force_majeure` computes `zeroTicks = nonTrafficableFields × 4` and passes `windowTicks: 4` (`compliance.ts:903-906`), so exactly one non-trafficable field satisfies `zeroTicks >= windowTicks`.
3. **Relief is not tied to the delivery window.** `claim_force_majeure` never checks that the contract's `deliveryDay` falls inside the filed weather window, nor that the contract's crop was affected.
4. **The filing prerequisite is not advertised.** `file_force_majeure` is not named by `get_force_majeure` (which only says `appealTool: 'claim_force_majeure'`) or by `get_contract_terms` (see [01-orientation.md](01-orientation.md)).
5. **Relief reconciliation can push cash negative.** `settleDueForwardContracts` posts the reconciliation debit without an `INSUFFICIENT_FUNDS` check (`marketing-contracts.ts:1190-1210`), unlike the cancel tool which checks cash first (`advanced-systems.ts:1878-1883`). With no overdraft guard the ledger cash simply goes negative.

## How to fix

- **Scope and expire the record.** In `fileForceMajeureRecord`, store the filing with a contract id or an explicit delivery window (`day` + window length), and have `claim_force_majeure` require the target contract's `deliveryDay` to fall inside it; clear or expire the record after the window closes.
- **Require a real window of zero trafficability** (e.g. `zeroTicks >= windowTicks` derived from the same multi-day window, not `fields × 4` vs 4).
- **Advertise the filing tool** in `get_force_majeure` and `get_contract_terms` (`filingTool: 'file_force_majeure'`, plus what evidence is missing).
- **Gate the reconciliation debit on available cash** or post it as a receivable/obligation, matching the cancel tool's `INSUFFICIENT_FUNDS` path.

## Evidence classes

- `runtime-probed`: `### 5a`, `### 5c`, `### 5d`, `### 6`.
- `source-verified`: `advanced-systems.ts:1996/2032/2049`, `compliance.ts:880/903`, `marketing-contracts.ts:110/268/299/314/1175-1230/1759`, `marketing-plan.ts:724`, `programs.ts:43`.
- `documented`: `lat.md/compliance-trade.md#Compliance and trade integrity`, `lat.md/marketing-channels.md#Forward contracts and collections`.
