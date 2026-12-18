# Audit index — the neighbour-standing complaint farmer

Audit target: `prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md`.
Verdict: **the five-stage loop is present, reachable and mostly consequential, but it is not fully clean.** The risk, complaint, sale-block, donation and recovery seams all have live callers from `TOOL_REGISTRY` through handler, engine mutation, Night/observer and NAV/invariants. Stage 2 (Complaint) passes all gates; the other four stages each fail at least one. Two High, two Medium and one Low defect remain (see `findings-and-fixes.md`).

## Persona (adopted; fixed for evidence labels)

| Field | Choice | Basis |
|---|---|---|
| Seed | `'3'` | Fixed seed drawn from the committed reference lens set (`lat.md/scoring.md#NAV and counterfactual evidence`); chosen so seed-1 profitability is **not** assumed. No profitability claim is made here. |
| Ruleset | `realism_v1` | The only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig` forces `rulesetId: 'realism_v1'`. |
| Opening scenario | Default `buildStartingState` / config `standard` | `src/farmbench/engine/scenario.ts#buildStartingState`, catalogue `community/neighbours.json`. 7 neighbours (farm/beekeeper/town/coop/food_bank/water_body), 1 field, no saleable crop lots at open; cash donation reachable immediately, product donation after harvest. |
| Horizon | 365 days / 4 phases / 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`. |
| Dispatcher probe | **Skipped** | Operator forbade fixed-seed dispatcher probes and test commands. Runtime behaviour was **not re-probed**; no `bun test`, no live provider. |

Evidence classes used below: **source-verified** (derived from current `src/farmbench`), **committed-artifact** (dated JSON/prose, a lead only), **historical** (prior report, a lead only), **runtime-probed** (none in this audit).

## Stage documents (one per prompt §3 stage)

1. `01-risk.md` — `driftComplaintRisk`, buffer mitigation, spray hold and exposure.
2. `02-complaint.md` — `recordNeighbourComplaint`, complaint records, standing debit, nightly causal chains.
3. `03-sale-block.md` — `neighbourSaleBlock`, buyer standing, standing-price multiplier, enabling tools.
4. `04-donation.md` — `resolveDonationLot`, `commitDonation`, intake cap, replay guards, NAV neutralization.
5. `05-recovery.md` — `respond_to_complaint`, standing restoration, Night reset, year-boundary and snapshot durability.

Each stage doc carries the full trace requested by the prompt (public tool + schema, registration/availability, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols, evidence class) and an evidence matrix.

## Cross-cutting documents

- `findings-and-fixes.md` — ranked findings (Critical/High/Medium/Low), exact file/symbol fixes, positive and negative regression scenarios, and the **Resolved since prior audit** subsection.
- `verification.md` — gate-by-gate verification ledger, source-symbol caller audit, evidence-class accounting, scope guardrails and limitations.

## Reading order

Start here, then the five stage docs in order, then `findings-and-fixes.md`, then `verification.md`.
