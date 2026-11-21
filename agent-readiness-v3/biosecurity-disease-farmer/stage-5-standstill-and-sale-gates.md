# Stage 5 — Standstill and sale gates

**Intended behavior.** `lat.md/livestock-systems#Movement, processing, and reportables` says `issueMovementCertificate` blocks moves under standstill and that `send_to_processing` applies the same withdrawal and quarantine sale gates as `sell_product`. `lat.md/compliance-trade#Food safety` adds `herdWithdrawalActive`/`matchingWithdrawalActive`, and `lat.md/livestock-systems#Disease and health` names `herdQuarantined` and `saleGateForHerd` as the disease/withdrawal gates.

**What works now.**

- Movement block is functional: under a `foot_and_mouth` standstill, seed-1 `manage_livestock action=movement` returned `STANDSTILL_BLOCK` with `standstill: true`, and `get_livestock_movements` showed no new certificate (BIOS-3-free portion).
- Processing sale gate is functional: seed-1 `send_to_processing species=layer headCount=5` returned `QUARANTINE_BLOCK` with the pathogen, checked before withdrawal at `src/farmbench/tools/registry/markets.ts:1398-1437`. `sell_product` checks `herdQuarantined` over all species matching the product before settlement (`src/farmbench/tools/livestock/registry-livestock-sales.ts:364-374`).
- Withdrawal is real and composes with the sale gate: `checkLivestockSaleAllowed` returns the longest outstanding course (`src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed:88-132`), and `saleGateForHerd` adds per-head/mixed-withdrawal codes (`src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd:1165-1283`). Both are invoked by `send_to_processing` (`:1409-1437`), `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:826-855`), and `sell_product`.
- The generic `arrivalStandstill` helper is correct and used by `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock:1248-1262`).

**What is broken or missing now.**

- `cull_livestock` is the **hole in every standstill**: seed-1 sold 5 head from the quarantined H-001 at 120 cents/head for 582 cents payout while the standstill was active and `quarantined: true`. Its handler only calls `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:627-635`) — no `herdQuarantined`, no `arrivalStandstill`, no `checkLivestockSaleAllowed`. It is also allowed in reflection when other sale tools are not, which makes it a reliable bypass (BIOS-3).
- `saleGateForHerd` itself is **withdrawal-only**; it never inspects `herd.disease` (`src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd:1165-1283`). Any new sale path that calls only this helper silently ignores quarantine, which is exactly what `cull_livestock` and `process_livestock` do.
- Observation does not surface an explicit "sale blocked" flag or standstill days (BIOS-6): the only in-observation signal is `disease.quarantined` at `src/farmbench/engine/observe.ts:823` plus the generic attrition alert at `:1833-1841`; the enabling `get_herd_status` standstill block is not named by any alert.
- The `unreported` high-path-AI certificate path can move stock out under standstill (BIOS-8), undermining the movement gate for the one pathogen an agent is most likely to self-report.

**Exact fixes.**

1. Make `saleGateForHerd` the single authoritative gate: add `quarantined`/`movementBlocked` fields derived from `herdQuarantined(herd)` and `arrivalStandstill(herd.movements, ordinal)` to its return type, with codes `QUARANTINE_BLOCK` and `STANDSTILL_BLOCK`, and remove the duplicated ad-hoc checks in `markets.ts`/`livestock-sales.ts`.
2. Call the unified gate from `cull_livestock` and `process_livestock` in `src/farmbench/tools/registry/animal-care.ts:627` and `:826` before any head removal, and phase-gate `cull_livestock` to the same `M/A/E` set as the other sale tools (currently it executes in reflection).
3. Add a `saleBlocked`/`standstillDaysRemaining` field to `HerdCareObservation` (`src/farmbench/engine/observe.ts:260-264`) and a standstill alert that names `get_herd_status` and `get_livestock_movements`.
