# Stage 4 — Mitigation

Question: can the agent move machines and sandbag stores, and does it mutate state?

## Design intent

`lat.md/environmental-systems.md` defines flood mitigation as a priced physical protection action.

## What works (source-verified)

- `respondToIncident` (`:318-409`) posts a real `repairs`/`cash` ledger entry, records the action and calls `applyPlaybookAssetEffect` (`:379`).

## What is broken / missing for an AI agent

- **F-05:** `applyPlaybookAssetEffect` (`:171-206`) flags **all** machines and structures, not selected assets; `pump` has no effect branch; cold-chain `check_cold_chain` stamps `coldStore` (dead seam, F-02).
- **F-04:** protection is cleared after one exposure night, so even a correct mitigation does not survive a multi-day flood.

## How to fix

Scope effects to selected asset ids, give `pump` a modeled effect, and honour `floodProtectedThroughDay` in the damage path.
