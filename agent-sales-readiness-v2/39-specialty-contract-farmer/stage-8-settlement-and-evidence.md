# Stage 8 — Settlement and evidence

The lens asks whether a specialty premium actually reaches cash, receivables, NAV or buyer standing in a fixed-seed year. Code posts real cash, but the committed "specialty" scenario is a generic spot sale and no counterfactual isolates the premium.

## What works

- The premium-bearing settlement posts `cash`/`crop_sales` through `postSpecialtySettlement` (`src/farmbench/tools/registry/markets-specialty.ts:1367-1402`), and scoring counts cash in NAV (`src/farmbench/engine/scoring.ts:404,490-511`). `ipPayableCents = max(amount, ipSettlementCents) − oversupplyDiscount` (`:1101-1105`) ensures the premium figure, not the flat commodity amount, is paid.
- `tests/unit/tools/wave-b-premiums.test.ts` observes a larger IP payout than a failed/flat settlement and cash deltas equal to `payableCents`; `tests/unit/engine/ip-identity-state-gates.test.ts` covers the state-derived gate path. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- `docs/reference/scripted-year-baseline.json:145-173` does include a `specialty_ip_malting_sale` mechanic scenario with `core: true` and `targetValueFlowCents: 50000`, so a specialty-labelled scenario is committed.

## What is broken or missing for an AI agent

- That scenario does not exercise the mechanic: `src/farmbench/runner/scripted.ts:1083-1102` stages a lot with `specialtyIdentity` then calls `get_malting_n_guidance`, two `end_phase` calls and **`sell_spot`** — not `settle_specialty_contract`. The baseline tool codes match (`scripted-year-baseline.json:156-172`), and its `finalHash` (`9f2557…`) is identical to `pulse_grain_sale` (`:53,149`), with the same profit/value flow (`:56,152`). So the artifact proves nothing about a programme premium.
- No counterfactual compares specialty settlement to generic grain on a fixed seed; `src/farmbench/validity/counterfactual.ts` has no specialty comparison.
- No standing or receivable effect (stage 5), so two of the four settlement sinks stay dark.
- Three `--seed 1` probes were EIO-blocked before dispatch.

## How to fix

1. Replace the `specialty_ip_malting_sale` scenario with a real chain: `sign_specialty_contract` → `record_isolation` → `file_specialty_document` → `sample_lot` → `settle_specialty_contract`, and publish cash/premium/hash deltas.
2. Add a seeded specialty-vs-generic NAV counterfactual and enforce it in `scripts/check-reference-year.ts`.
3. Wire buyer standing/receivables (stage 5) and re-probe when the mount permits. [[lat.md/validity-evidence#Baselines]]

## Evidence

`markets-specialty.ts:1101-1105,1367-1402`; `scoring.ts:404,490-511`; `src/farmbench/runner/scripted.ts:1083-1102`; `docs/reference/scripted-year-baseline.json:49-73,145-173`; `tests/unit/tools/wave-b-premiums.test.ts`. Source/artifact-verified; no probe result. [[lat.md/validity-evidence#Baselines]]
