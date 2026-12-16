# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** The deadstock clock posts cash charges, cuts neighbour standing and can seed an outbreak on the Night path (`finance/lifecycle-night.ts:42`; `livestock-husbandry.ts:1510-1560`), so leaving deadstock undisposed has real NAV/standing consequences in-season.
- **source-verified** A live cull sale posts cash and removes herd value (`registry-livestock.ts:2918-3000`), so the sale path is real value.
- **source-verified** The two paths are distinguished in state and in refusal codes: deadstock is never sold, culls are.
- **committed-artifact** `lat.md/livestock-systems.md#Welfare and husbandry#Disposal compounding and pen recovery actions` documents the compounding clock.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the deadstock charge is traced from the Night pass.
- **source-verified** No paired lens isolates dispose-on-time vs late in the lifecycle drivers.

Verdict: both mechanics are real; the disposal plumbing is fragmented.
