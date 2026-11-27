# Stage 8 — Settlement and evidence

The final question is whether cull-to-cash value flow is reachable and evidenced over a season. Cash posting and book-value removal are real, and a committed cull mechanic scenario now exists — but it exercises the other cull outlet, so the persona's `sellLivestock` path has no season evidence.

## What works

- `sellLivestock` posts cash, consumes head, removes book value and records reputation (`src/farmbench/tools/livestock/registry-livestock.ts:1492-1540`), all of which reach NAV through `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- `docs/reference/scripted-year-baseline.json:211-218` now includes a `livestock_cull_auction` mechanic scenario (seed 1, `profitCents:-684`, `targetValueFlowCents:116`, `ledgerBalanced:true`, `toolCodes:[{tool:'cull_livestock',code:'OK'}]`), corresponding to `src/farmbench/runner/scripted.ts:1127-1137`. This closes the v1 "no cull season evidence" gap for that outlet. [[lat.md/validity-evidence#Baselines]]
- Four phases × 365 days run 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- The committed scenario calls `cull_livestock`, which prices at `defaultCullPriceCentsPerHead` only (`src/farmbench/tools/registry/animal-care.ts:749`), bypasses the state-derived `cullClassForHerd`/`cullPriceCurve` and makes no reputation call. The persona's `sellLivestock` path therefore has no published cash/NAV band.
- No cull-specific calibration band exists in `src/farmbench/validity/calibration.ts`, so the 116c value flow is provisional rather than validated. [[lat.md/validity#Calibration and performance]]
- `lat.md/validity-evidence.md:11` still describes an older baseline (seeds 2–3 profitable, seed 1 −478,835c), while the current artifact records −470,673 / +883,993 / +1,511,275c; the prose is stale relative to the committed file.

## How to fix

- Add a `sell_livestock cull` mechanic scenario that waits out standstill, uses the state-derived class curve, verifies `ΔNAV == cash − bookValueRemoved − fines` and publishes score/NAV bands for seeds 1–3.
- Reconcile the two outlets through one pricing/settlement helper and add a cull-price calibration band; update the validity prose to match the artifact.

## Evidence

- `docs/reference/scripted-year-baseline.json:1-45,211-218`; `src/farmbench/runner/scripted.ts:1127-1137`; `src/farmbench/tools/registry/animal-care.ts:749,789-812`; `src/farmbench/tools/livestock/registry-livestock.ts:1492-1540`; `lat.md/validity-evidence.md:11`. [[lat.md/validity-evidence#Baselines]]
- Probe availability: `--seed 1` blocked by EIO; season claims rest on the committed artifact.
