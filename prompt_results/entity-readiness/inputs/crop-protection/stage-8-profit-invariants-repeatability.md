# Stage 8: Profit, invariants and repeatability

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase (`src/farmbench/engine/input-market.ts:920-932`), delivery (`:1076-1092`), application (`src/farmbench/engine/crop-operations.ts:852-1080`). | source-verified |
| No double count | Completion consumes the litres and expenses their book value (`src/farmbench/engine/crop-operations.ts:899-929`). | source-verified |
| Invariants | `assertStateInvariants` each tick; resistance and residue fields are bounded in `src/farmbench/engine/application-constraints.ts:1805-1861` and the state invariants. | source-verified |
| NAV | Inventory is a NAV bucket (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives tick | Resistance stamps, residues and plant-back stamps are persistent state read by later ticks (`src/farmbench/engine/crop-operations.ts:209, 1329-1364`). | source-verified |
| Second season | Plant-back and residue stamps carry year/day and outlive the season; resistance persists per mode. | source-verified |
| Economics | No SKU-attributable economics: no calibration ties a pass cost to a realised yield/quality gain (F-03). | source-verified (absence) |

## Source-derived arithmetic

- One litre of `herbicide-broadleaf` costs 1,850 ¢ (`crop_protection.json`); a 1.5 L/ac pass over 40 acres costs 111,000 ¢ before multipliers.
- Under-dosing (e.g. 60 % of the 2.5 L/ac max) adds 0.15 resistance per pass, and each same-mode pass adds 0.06 (`src/farmbench/engine/application-constraints.ts:1842-1861`), so ten same-mode passes saturate the 0..1 stamp.
- This bounds magnitudes; it does **not** prove a positive return.

## Trace

- Public tools: `order_input`, `spray_field`, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `applySprayWorkOrder`.
- Scheduler/Night: scheduler completion; agronomy pass; finance Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, residues, resistance stamps.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **PRO-5 (Medium):** economics not evidenced (no SKU-attributable calibration; the pesticide economics are unproven).

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
