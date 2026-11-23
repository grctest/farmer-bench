# Stage 7 — Liability

The persona's "decommission liability" is partly real but not a cash obligation. Conversion books 10% of capital as an `accounts_payable` liability with an offsetting `losses` debit, and NAV subtracts that payable, so it is a genuine balance-sheet effect. However no system debits cash at end of life within the 365-day horizon, and `retire_enterprise target='energy'` releases the liability by debiting `accounts_payable` and crediting `other_income` — a non-cash reversal that books income without paying anyone.

## What works

- Decommission is computed and posted at conversion: `decommissionLiabilityCents = round(capitalCents * DIVERSIFIED_DECOMMISSION_SHARE)` (`src/farmbench/engine/diversified-enterprises.ts:422-424`, share `0.1` at `:175`) with balanced `losses`/`accounts_payable` entries (`:434-450`) and a data echo including the cumulative total (`:512-518`).
- It is observable and NAV-relevant: `diversifiedDecommissionLiabilityCents` (`:243-250`) is called by `get_enterprise_status` (`diversification.ts:262-263`), and `outstandingObligationsCents` includes `accounts_payable` in NAV (`scoring.ts:758-763`, folded at `:420-438`). So conversion really lowers NAV by the liability amount.
- The site also carries a 60%-resale structure (`:481-491`), subject to storm-condition write-downs (`events.ts:529-536` → `infrastructure-assets.ts:341-395`) and forced-liquidation haircuts in scoring (`scoring.ts:400-460`). [[lat.md/enterprise-economics]]

## What is broken or missing for an AI agent

- **No end-of-life cash debit.** A caller trace for `decommissionLiabilityCents`/`energySites` across `src/` found no settlement or nightly system that pays the liability out of cash; the only other mutation is divestiture. Within one 365-day season there is no end-of-life event at all, so an agent that books revenue while ignoring decommission faces no cash consequence.
- **Divestiture releases the liability to income, not cash.** `retire_enterprise target='energy'` (`diversification.ts:326-382`) computes the liability (`:333-336`) and posts `accounts_payable` debit / `other_income` credit (`:337-356`). Cash is untouched; the prior `losses` debit is effectively reversed as other income. This is a bookkeeping reversal, not a decommission payment, and it can flatter reported income if any reporting path consumes `other_income`.
- **The `retire_enterprise` tool also strips `energyUse` and removes the structure** (`:361-373`), so a divested site silently disappears; decommission is released even though the physical obligation would normally follow the asset.
- The docs say only that conversion "records decommissioning liability" (`lat.md/enterprise-economics.md:47`) and never clarify that it is book-only within the scored horizon. [[lat.md/validity-evidence#Baselines]]

## How to fix

- Add an explicit end-of-life or annual decommission settlement that debits cash from `accounts_payable` on a published schedule, or rename the seam to `decommissionReserve` and state plainly that it is a book obligation not paid within the 365-day horizon.
- On divestiture, carry the liability to the buyer/structure or pay it from cash rather than crediting `other_income`; add a regression test asserting cash decreases by the liability when an energy site is retired.
- Surface `decommissionLiabilityCents` and its due day in `buildObservation`/`get_enterprise_status` so the agent can plan for it.

## Evidence

Source-verified: `diversified-enterprises.ts:173,175,243-250,422-450,481-491,512-518`; `diversification.ts:326-382`; `scoring.ts:420-438,758-763`; `events.ts:529-536`; `infrastructure-assets.ts:341-395`. Full `src/` caller trace found no cash-paying decommission path. Wiki: [[lat.md/enterprise-economics]], [[lat.md/validity-evidence#Baselines]].
