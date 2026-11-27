# Stage 8 — Settlement and evidence

The lens asks whether the malting premium and feed discount actually reach cash/NAV in a fixed-seed year. Code posts both on two paths, but no committed artifact isolates them and the committed "specialty" scenario is a corn spot sale.

## What works

- `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:458-480`) pays contract price in spec and feed price out of spec; its two live callers (`src/farmbench/tools/registry/markets-specialty.ts:1224`, `src/farmbench/tools/registry/logistics.ts:1124`) post balanced cash entries. `scoring.ts:404,490-511` counts cash in NAV. [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
- `tests/unit/tools/wave-b-premiums.test.ts` observes a larger malting payout than feed and cash deltas equal to `payableCents`; `tests/unit/engine/planting-establishment.test.ts:607-664` ties nitrogen/timing to the accepted quality.
- `docs/reference/scripted-year-baseline.json:14-44` publishes a reproducible 365-day result (seed 1/2/3 −470,673 / +883,993 / +1,511,275 cents; `profitable:false/true/true`) with flags checked against recomputed profit. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- The `specialty_ip_malting_sale` mechanic scenario (`docs/reference/scripted-year-baseline.json:145-173`) calls `get_malting_n_guidance` for **corn** and then `sell_spot` (`src/farmbench/runner/scripted.ts:1089-1100`); `sell_spot` applies no MALTING premium (stage 3). The scenario's hash and value flow are identical to `pulse_grain_sale` (`:53,149,56,152`), so it proves nothing about malting.
- No in-spec/out-of-spec cash counterfactual exists in `src/farmbench/validity/counterfactual.ts`; `scripts/check-reference-year.ts` verifies NAV/profit/lots/hashes but not malting price deltas.
- No standing effect on specialty malting settlement (stage 4), so one of the four settlement sinks stays dark. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- Root `README.md:3` quotes older profit figures (−478,835 / +945,707 / +1,469,650) than the current artifact, so prose grounding is stale even though [[lat.md/validity-evidence#Baselines]] was updated.
- Three `--seed 1` probes were EIO-blocked before dispatch.

## How to fix

1. Replace the mechanic scenario with an actual barley chain that harvests an in-spec and an out-of-spec lot and settles both through `settle_specialty_contract`, publishing `grade`, `payableCents` and `cashCents`.
2. Add a seeded malting-vs-feed NAV counterfactual and enforce it in `scripts/check-reference-year.ts`.
3. Wire buyer standing, and reconcile `README.md:3` with the artifact. [[lat.md/validity#Validity#Publication gates]]

## Evidence

`specialty-contracts.ts:458-480`; `markets-specialty.ts:1224`; `logistics.ts:1124`; `scoring.ts:404,490-511`; `tests/unit/tools/wave-b-premiums.test.ts`; `docs/reference/scripted-year-baseline.json:14-44,145-173`; `src/farmbench/runner/scripted.ts:1089-1100`; `README.md:3`. Source/artifact-verified; no probe result. [[lat.md/validity-evidence#Baselines]]
