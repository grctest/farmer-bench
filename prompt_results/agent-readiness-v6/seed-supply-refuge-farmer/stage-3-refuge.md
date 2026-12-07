# Stage 3 — Refuge

Trace order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side
refuge gate; verify persisted evidence, required share, shortfall codes, recovery.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `refugeAcres|refuge_acres|refuge`, `refugeTotalAcres|refuge_total_acres|totalAcres` read by `order_input` (`inputs.ts:291-297`) |
| Reachable | **Fail (inert)** | `refugeOrderGate` returns `OK { required:false }` whenever no programme declares a refuge document (`input-market.ts:1261-1263`) |
| Executed | Partial | Gate code runs, but the requirement lookup always misses |
| Effective | **Fail** | No programme document contains `refuge`, so `programmeRequiresRefuge` is always false (`specialty-contracts.ts:684-1020`) |
| Observable/recoverable | Partial | `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` codes and `enablingTool: order_input` exist but never fire on real state |
| Settled/durable | n/a | No refuge settlement loop is live |
| Repeatable/economical | n/a | — |

## Trace

- **Tool/schema.** `order_input` refuge argument family (`inputs.ts:291-326`).
  Malformed bands (total ≤ 0, acres ∉ [0,total]) are rejected with a specific
  `VALIDATION_ERROR` and an `acceptedBand` readout.
- **Handler.** `refugeOrderGate` (`input-market.ts:1250`) → `refugeRequirementForSeedProduct`
  (`input-market.ts:1164`) → `programmeRequiresRefuge` (`input-market.ts:1159`,
  regex `/refuge/i` on document ids) over signed contracts and
  `SPECIALTY_PROGRAMME_TERMS`.
- **Engine mutation.** Persists attested acres on the scheduled delivery's
  `specialtyIdentity` (`input-market.ts:866-876`).
- **Scheduler/Night caller.** Planting activation calls
  `refugeRequirementForSeedProduct` and, under `refugePolicy=strict`, `seedOrderRefugeCheck`
  (`src/farmbench/tools/registry-work-order-planting.ts:1519-1560`).
- **Persisted state/invariants.** `persistedRefugeAcres` reads lots, scheduled
  deliveries and fields (`input-market.ts:1206`).
- **Observation/alert.** `SEED_REFUGE_SHORTFALL` notice on the order path
  (`input-market.ts:962`).
- **Ledger/NAV.** No refuge-specific posting.
- **Source symbols.** `refugeOrderGate`, `refugeRequirementForSeedProduct`,
  `programmeRequiresRefuge`, `REFUGE_REQUIRED_PCT` (`specialty-contracts.ts:413`).
- **Evidence class.** source-verified.

## Finding

**M-64-2 (Medium, still open).** Every entry in `SPECIALTY_PROGRAMME_TERMS`
(`specialty-contracts.ts:684-1020`) lists document ids such as
`approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample`,
`malting_spec` — none contains `refuge`. Therefore `programmeRequiresRefuge` is
always false, `refugeRequirementForSeedProduct` always returns `undefined`, and
`refugeOrderGate` always returns `OK { required:false }`. The "still open" note
**M-64-3 (planting-side check unreachable)** is more precisely: the planting gate
is *wired* (`registry-work-order-planting.ts:1524`) but *inert* for the same
reason; it can only be entered with a caller-supplied `refugePolicy=strict`, and
even then the requirement is absent so it passes trivially. See
[findings-and-fixes.md](findings-and-fixes.md#m-64-2).

Stage verdict: **Inert / Not functional for refuge enforcement**, though the
surrounding argument validation is functional.
