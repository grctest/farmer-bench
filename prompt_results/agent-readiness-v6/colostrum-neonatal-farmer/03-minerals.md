# 03 — Minerals

Trace `manage_livestock action=minerals`, the deficiency-recording aliases,
inventory lots, quantity units, Night balancing and real correction of flags.

Evidence class: **source-verified**.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | `manage_livestock` action enum includes `minerals`; follow-up aliases `mineral`, `mineral_supplement`, `supplement_minerals`, `set_mineral_deficiencies`, `set_deficiencies`, `record_deficiencies`, `assess_mineral_status` | `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3660`); follow-up table (`registry-livestock-followups.ts:1612–1620`) — source-verified |
| Reachable | `manage_livestock` `phase:'M/A/E'`; needs an existing livestock lot (`inventoryLotId`) with product `mineral-mix` or `sheep-mineral` and `unit:'kg'` | source-verified |
| Executed | `mineralsFollowup` (`:692`) → consume lot → `supplementMinerals` → `mineralBalancingDose` → `setMineralDeficiencies` | source-verified |
| Effective | `herd.minerals.inventoryKg` grows; the oldest non-`minerals low` flag clears only when cover ≥ 2× daily need; Night tick `applyMineralTick` consumes and balances | source-verified |
| Observable | `get_herd_status.minerals`, observation `mineral` block, `mineral:deficiency` alert, `MINERAL_BALANCED` notice | source-verified |
| Settled | inventory lot value is reduced (no cash posting: the original purchase was posted); no separate expense | source-verified |
| Recoverable | missing/invalid lot → `INSUFFICIENT_INVENTORY` or `VALIDATION_ERROR` with `accepted` list; caller `clearDeficiencies` is echoed as `ignoredArgs` | source-verified |
| Repeatable | flags re-derived by `deriveMineralDeficiencies` on each assessment; day-over-day inventory math | source-verified |

## Trace

- **`mineralsFollowup`** (`registry-livestock-followups.ts:692`):
  - lot gate: `lot.productId ∈ {mineral-mix, sheep-mineral}` and `unit === 'kg'`;
    otherwise `INSUFFICIENT_INVENTORY` with `accepted`.
  - `quantityKg` must be positive and ≤ `lot.quantity`; otherwise
    `VALIDATION_ERROR {quantityKg, availableKg}`.
  - consumes the lot (value prorated), calls `supplementMinerals(herd, qty,
    clock, [], productId)` (`livestock-nutrition.ts:238`) → adds `inventoryKg`,
    stamps `lastSupplementedYearIndex/Day`, `lastProductId`, +0.5 health.
  - `mineralBalancingDose` (`:316`) returns `doseKg = round(dailyNeed*1000)/1000`
    and `clearsFlag = oldest real flag` only when `flags.length>0 && dailyNeed>0
    && inventoryKg >= dailyNeed*2`; otherwise `doseKg 0`.
  - `setMineralDeficiencies` filters the cleared flag; caller flags are never
    accepted (`clearDeficiencies` echoed in `ignoredArgs`).
  - Returned `minerals` + `balance` are re-derived via `mineralStatus` /
    `mineralBalanceReport`.
- **Deficiency recording (`deficienciesFollowup`, `:898`)**: ignores any caller
  `deficiencyFlags`/`flags`/`deficiencies` (echoed as `ignoredArgs`) and writes
  `deriveMineralDeficiencies(herd)` (`livestock-nutrition.ts:288`): `minerals low`
  when `inventoryKg < 2×dailyNeed`, `low condition` when `conditionScore < 2.5`,
  `poor health` when `healthPct < 60`; deduped and capped at 16.
- **Daily/Night effect (`applyMineralTick`, `:163`, called from
  `livestock-tick.ts:326` → `thermalReserveForHerd`):** subtracts
  `head × 0.02 / 4` per phase; sets/clears `minerals low` at
  `inventoryKg < dailyNeed×2`; on `night`, if cover ≥ 2× daily need and a real
  flag exists, consumes one extra daily need and clears the oldest flag, emitting
  a `MINERAL_BALANCED` notice (`livestock-tick.ts:329`). `deficiencySeverity`
  (`:196`) excludes `minerals low` and counts real flags /3 (capped 1) → the
  Night health penalty at `herdSufficiency` (`livestock-tick-helpers.ts:303`).
- **Persistence/invariants:** `HerdMineralState` (`herd-care-state.ts:57`);
  `deficiencyFlags` bounded to 16 (`invariants-livestock.ts:317–320`);
  `inventoryKg >= 0`; `copperDoseStamps` bounded to 16 and unique (`:167–178`).
- **Caller-controlled economics:** `clearDeficiencies` cannot settle; `quantityKg`
  cannot exceed the lot; the lot's own `valueCents` prices the consumption.

## Outcome

The mineral stage is **functional**: state-derived deficiencies, lot-bound dosing,
Night consumption and the balancing loop all persist and are visible. Remaining
friction is Low: flags other than `minerals low` are only refreshed when
`assess_mineral_status` is called, so the *Night* health penalty can stay applied
to a stale flag until the agent re-assesses. No blocking defect.

Open findings: none blocking; see CN-M (invariant coverage) and the stale-flag
note in `findings-and-fixes.md` (CN-P).
