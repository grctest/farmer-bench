# Stage 3 — Margin

The agent needs the custom-work margin basis to reach cash rather than being a displayed figure. **Margin is real and posts cash, but the helper is repurposed with a unit rate of 1 cent and the cost basis is caller-supplied, so the published rate×units revenue model is not the one settled.**

## What works

- `customWorkMarginCents` (`src/farmbench/engine/ancillary-income.ts:135-146`) computes `customWorkRevenueCents(rate, units) - customWorkCostCents(costs)` (`:110-117,120-132`) and is called live at `src/farmbench/tools/registry/finance.ts:1841-1848`.
- Net cash is posted from the computed `marginCents - liabilityCents` (`finance.ts:1849,1871-1888`), with the gross custom-work credit posted to `custom_work` (`:1925-1933`) and `cashCents` rewritten from the ledger (`:1950-1955`). [[lat.md/finance#Ledger]]
- The helper module header now correctly states the helpers are shared by `record_ancillary_income` (`ancillary-income.ts:9-10`), so source readers are not misled into treating them as advisory.

## What is broken or missing for an AI agent

- **F-05 — the margin helper is fed a fake rate.** `customWorkMarginCents({ rateCents: 1, units: recordedCents, ... })` (`finance.ts:1841-1848`) collapses revenue to the capped recorded amount; the documented `rateCents × units` basis from `ancillary-income.ts:110-117` is bypassed. A change to the published offer rate can no longer be reconciled to the margin figure the agent sees.
- **F-05 — costs are caller-supplied and only positivity-checked.** `fuelCents`, `laborCents`, `wearCents` and `travelCents` come from `numberArg` with `Math.max(0, Math.round(...))` (`finance.ts:1792-1808`), so an agent can understate costs to inflate net cash. The engine helpers that would price machine wear/fuel (`src/farmbench/engine/machinery.ts#repairQuoteCents`, `#machineFuelBurnL`) and contractor capacity (`src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`) are never linked to ancillary settlement. [[lat.md/machinery-labor#Machinery, labor, and stores#Contractor capacity]]
- **F-05 — capacity check covers only owner hours against a constant 12.** `OWNER_ANCILLARY_HOURS_AVAILABLE` (`finance.ts:1734-1748`) is the sole gate; a job can settle without a free machine or crew, despite the module doc claiming jobs consume "machine hours or risk" (`ancillary-income.ts:4-8`).

## How to fix

1. Use the published offer's `rateCents × units` as the single revenue basis for both the gross calculation and `customWorkMarginCents`, and pass the same values into `customWorkLateLiabilityCents`.
2. Bind machine/crew or contractor capacity at the tool boundary using `contractorQuotedRateCents`/`bookContractor` and validate cost fields against catalog-derived ceilings instead of trusting `numberArg`.
3. Return `revenueCents`, `costCents`, `marginCents`, `liabilityCents` and `cashDeltaCents` together so the agent can reconcile margin to cash in one envelope.

## Evidence

Source-verified: `ancillary-income.ts:4-10,110-146`; `finance.ts:1734-1748,1792-1849,1871-1955`; `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`; `src/farmbench/engine/machinery.ts#repairQuoteCents`. [[lat.md/machinery-labor#Machinery, labor, and stores#Contractor capacity]] No fixed-seed probe result is available (F-10).
