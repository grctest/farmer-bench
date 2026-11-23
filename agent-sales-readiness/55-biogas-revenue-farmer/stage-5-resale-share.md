# Stage 5 — Resale share

The question is whether `DIVERSIFIED_RESALE_SHARE` is applied to digester disposal in a real sale. It is applied — but only to a **book resale value** that feeds NAV, never to realized cash. `buildDigester` sets the new structure's `resaleValueCents = capital * 0.6`, and scoring counts that value in the structures bucket. There is no digester sale tool; `retire_enterprise target=digester` simply removes the asset and record with no ledger posting. An agent can book the resale share but cannot collect it within the benchmark.

## What works

- `DIVERSIFIED_RESALE_SHARE = 0.6` is a published constant (`src/farmbench/engine/diversified-enterprises.ts:173`) with real production callers: `energyNavDeltaCentsPerAcre` (`:225-241`), `convertFieldToEnergy` structure resale (`:489`), and `buildDigester` (`:674,728,742`). It is not dead code. [[lat.md/enterprise-economics#Diversified enterprises]]
- On a successful digester build, the appended structure carries `resaleValueCents: Math.round(capitalCents * DIVERSIFIED_RESALE_SHARE)` = 3,600,000 cents from 6,000,000 cents capital (`src/farmbench/engine/diversified-enterprises.ts:695,720-730`).
- That value reaches NAV for real: `collectRawSums` sums `structure.resaleValueCents` into the `structures` bucket (`src/farmbench/engine/scoring.ts:343-346`), `computeNav` applies a structures haircut of 1 (`:477-482,518-533`), and `environmentalQualityBreakdown` uses the same resale basis for condition write-downs (`:236-246`). Forced liquidation applies a 0.5 structures haircut (`:497-504`), so a healthy digester contributes 3,600,000c to book NAV and 1,800,000c on forced liquidation.
- `build_digester` returns `data.navDeltaCents` (`:740-743`) and `get_enterprise_status` exposes `energyEconomics[].navDeltaCentsPerAcre` plus the digester record (`src/farmbench/tools/registry/diversification.ts:252-260`), so the book effect is observable before and after.

## What is broken or missing for an AI agent

- **No realized digester disposal.** `retire_enterprise` digester branch (`src/farmbench/tools/registry/diversification.ts:383-404`) filters the structure and empties `diversified.digesters`, but posts no ledger entry and credits no cash. The 3,600,000-cent resale value simply disappears from NAV. The energy branch at `:326-382` at least releases its decommission liability; the digester branch has no equivalent settlement.
- **No `sell_structure` / digester sale tool exists.** Tool-name search finds `sell_machine` (`src/farmbench/tools/registry/machinery.ts:477`) but no structure-sale route, so an agent has no way to convert `DIVERSIFIED_RESALE_SHARE` into cash. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- **The advisory `navDeltaCents` understates the one-year economic reality only in one direction.** The build-time figure is `400_000 + 3_600_000 - 6_000_000 = -2_000_000` cents (`:740-743`), which correctly captures the first-year NAV drag, but it is returned as `data`, never surfaced in `buildObservation`, so an agent must call the tool and read response data to learn it.
- The rejection-time `navDeltaCents` for an undersized herd is an inline recomputation (`:672-675`) rather than the same constant-derived expression used on success, so the two figures can drift.

## How to fix

- Add a `sell_digester` (or generic `sell_structure assetId=…`) route that posts cash = `structure.resaleValueCents * published condition factor`, credits other income, removes the structure and clears `diversified.digesters`, and returns the realized proceeds; assert a balanced ledger and NAV reconciliation in a seeded test.
- Make `retire_enterprise target=digester` either route through the same sale settlement or be documented as a pure abandonment with an explicit `realizedProceedsCents: 0` in its result data.
- Expose the build `navDeltaCents` as an observation field or prerequisite in the `digester` profit opportunity so the agent can see the −2,000,000c one-year drag before spending capital.

## Evidence

Source-verified: `diversified-enterprises.ts:173,225-241,489,674,695,720-743`; `scoring.ts:236-246,343-346,477-482,497-504,518-533`; `diversification.ts:383-404,252-260`; `machinery.ts:477`. Tool-name inventory confirmed no `sell_structure`. The seed-1 probe's terminal `structures` bucket is `6,500,000` (unchanged from opening), consistent with the driver never building or disposing of a digester; resale-to-cash is therefore source-verified as absent, not probe-fabricated.
