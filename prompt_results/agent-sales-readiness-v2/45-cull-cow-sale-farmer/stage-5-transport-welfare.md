# Stage 5 — Transport welfare

The persona expects transport welfare to change the sale outcome. The payout multiplier and welfare violation are live; mortality is still notice-only and two shrink figures can disagree.

## What works

- `transportWelfare` is called at `src/farmbench/tools/livestock/registry-livestock.ts:1474` with condition, hours, head and `herdWelfare(state, herd).score`; its `payoutMultiplier` reduces `netRevenueCents` (`:1484-1488`).
- A poor journey triggers `recordWelfareViolation` (`registry-livestock.ts:1490`), which feeds compliance fines and nightly inspection (`src/farmbench/engine/compliance.ts`, [[lat.md/compliance-trade#Compliance filings]]). [[lat.md/livestock-systems#Welfare and husbandry]]
- `recordSaleReputation` is now called on a successful cull (`registry-livestock.ts:1533`), so a sale moves buyer standing (the v1 standing gap is closed).
- The result echoes `transportCondition`, `transportHours`, `transportScore`, `transportShrinkPct`, `transportMortalityHead`, `welfareDelta` and `welfareViolation` (`:1564-1570`).

## What is broken or missing for an AI agent

- `transport.mortalityHead` is echoed but never removed from the herd: `head` alone is subtracted at `:1515-1519` and only a sale movement is appended (`:1521-1531`). A reported death still counts as live inventory.
- Two shrink figures coexist: caller `shrinkPct` drives `shrinkCents` (`:1478`), while `transport.shrinkPct` is published as `transportShrinkPct` (`:1567`) but does not affect the ledger.
- Poor welfare produces a compliance violation but no explicit reputation haircut tied to the welfare result; the standing call at `:1533` uses revenue only, so a poor-transport cull and a careful one of equal revenue move standing identically.

## How to fix

- Apply `mortalityHead` to herd head/value with a death movement; reconcile the two shrink signals into one auditable figure; add a state-derived negative reputation adjustment keyed to `transport.violation`.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock.ts:1474-1490,1514-1531,1564-1570`; `src/farmbench/engine/livestock-welfare.ts#transportWelfare`; `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/reputation.ts#recordSaleReputation`. [[lat.md/community-welfare#Animal care]]
- Probe availability: `--seed 1` blocked by EIO; mortality/shrink behaviour is source-verified.
