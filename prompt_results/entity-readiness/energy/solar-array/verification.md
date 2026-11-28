# Verification — Solar array (`solar`)

Verdict: **Partially functional**. Technical support: One solar site is catalog-backed, bounded, metered from state weather, settled once per year with a contracted floor and a caller-proof export sale, disclosed through status tools and included in NAV. The decommission payable has no discharge seam and the prompt cites one stale NAV path.. Economics: 900,000¢/acre capital, 120,000¢/acre reference revenue, 12 kW/acre at PR 0.8, 40% contracted floor and 8¢/kWh are source-verified constants; no fixed-seed 365-day payback was run, so payback/profitability is not claimed..

## Method

1. Read the prompt end to end, then read current `lat.md/` design docs and root `README.md`/`CHANGELOG.md` as the implementation map.
2. Adopt the persona and record seed/ruleset/scenario/horizon (below).
3. Re-derive reality from `src/` by direct reads: catalog rows → registry/availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
4. Search for live callers of every named helper before calling any mechanic dead.
5. Compare each prior finding in this folder with current source; keep, revise, or mark resolved.
6. Rewrite every deliverable in this folder; change nothing outside it.

## Persona record and evidence classes

- Seed/ruleset/scenario/horizon: `fixed seed not executed (source-only)` / `current working-tree src/ + lat.md/ implementation map` / `agent converts one empty field to a metered solar site and settles one year` / `365-day season plus a second year for settlement persistence (not run)`.
- **source-verified**: claim read directly from current `src/` in this pass (primary class for every finding).
- **committed-artifact**: the pre-existing documents in this folder, used only to preserve finding IDs and locate probes; dated, not proof of current behavior.
- **runtime-probed**: none. No minimal fixed-seed public-dispatcher probe was run because no explicit operator authorization was given.
- **historical**: prompt premises that predate current source (e.g., a crop absent when the prompt was authored but present now).

## What was deliberately not run

- `bun test` and the full check chain (explicitly excluded by the prompt).
- Live model provider or full 365-day seasonal simulation; therefore no claim of runtime success, crop profitability, or deterministic seed outcome is made.
- Any change to source, tests, catalog, configuration, prompts, golden/reference artifacts, `lat.md/`, or folders outside the eight assigned deliverable folders.

## Verification notes specific to this entity

- The 40% floor and 8¢/kWh were proven by reading settledLotPrice branch logic, not by forcing a below/above-floor counterfactual.
- The exported prices parameter of settleEnergyContracts (:802-807) is not reachable from the public tool, which passes only state-derived weather (:224-227).

## Source-derived conclusions that do not require runtime

- Catalog membership, constant magnitudes, exported-vs-private helpers, presence/absence of live callers, and guard ordering are decidable from source alone.
- Whether a dispatcher path actually succeeds, whether a fixed seed is profitable, and whether a rejection code is returned at runtime are **not** established here.

## Deliverables rewritten in this pass

- README.md, findings-and-fixes.md, verification.md, and one document per section-3 stage listed in the README index.
