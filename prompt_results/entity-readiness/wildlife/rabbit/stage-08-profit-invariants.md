# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `rabbit` through control cost against damage avoided
on the host crop, repeat a second season to prove seasonal pressure and controls
persist, and report technical support and economics separately.

## Recorded run context

| Item | Value |
|---|---|
| Seed | `rabbit-audit-2026` (recorded, not executed) |
| Ruleset | standard (`strictDamageGate` false) |
| Opening scenario | default `buildStartingState` (1 lease, day 1 = March 1) |
| Horizon | 365 days (1,460 ticks) |
| Runtime probe | not performed |

## Source-level reconciliation

For a host crop inside the rabbit window, per day:

```
rabbitDamage(day) = pressure(day) * 0.035 * remaining(day)
qualityFactor(day) = 1 - min(0.18, sum_species damage(day))
```

- The quality factor feeds `cumulativeQuality` through
  `phenology.ts#advanceCropDay` → `dailyQualityProduct` → `seasonQualityIndex`, and
  harvest settles `biologicalYield(stand.yieldPotentialPerAcre,
  stand.cumulativeQuality)` (`crop-zones.ts` line 1290, `yield.ts` line 33).
- Control cost is booked once at install: `crop_protection` debit / `cash` credit
  (`installWildlifeControl` lines 825–840). There is no separate damage loss ledger
  entry; the economic effect is only via yield.
- At the published threshold of 0.132, the actual avoided damage per acre from one
  `repellent` over its 30-day life is
  `0.132 * 0.035 * (sum_{d=0}^{29} (0.38 - 0.009d)) = 0.132 * 0.035 * 7.485 ≈ 0.0346`
  of crop value, i.e. ≈ 3,460¢/ac against the 900¢/ac cost (real break-even pressure
  ≈ 0.034). The published `preventableLossCentsPerAcre`/`netBenefitCentsPerAcre` at
  the same pressure are 6,840¢/ac and 5,940¢/ac, roughly 2× the avoided loss because
  they price the 0.18 cap across the full 90-day window rather than the control's
  30-day life against the per-day path. This is RAB-03.
- The only rabbit control lasts 30 of the 90 vulnerable days and decays to 11% (~RAB-04),
  so seasonal cover is partial and re-purchase is required.

## Invariants

| Invariant | Source | Check |
|---|---|---|
| At most 4 active controls per field | `invariants-extra.ts` lines 618–634 | enforced at write and checked each Night |
| At most 12 observations per field | `invariants-extra.ts` lines 618–625 | enforced at write; stale records pruned |
| Valid species/control ids and days 1..365 | `invariants-extra.ts` lines 627–646 | enforced |
| Single-writer ledger, balanced entry | `installWildlifeControl` lines 825–840 | debit == credit; cash recomputed via `accountBalanceCents` |
| Unique ids | `uniquePrefixedId('WC', …)` / `('WS', …)` | global across fields |
| Observation values finite 0..1 | `invariants-extra.ts` lines 637–646 | enforced |

## Durability and repeatability

- `FieldState.wildlife` is plain persisted state; it survives the tick, phase and year
  boundary. Harvest keeps the seam because inline field objects spread the previous
  field and clear only `cropStand`.
- Once a seam exists, hidden pressure continues to apply to future host plantings
  (documented contract, `max age 30` only governs alerts/reads). Controls expire by
  elapsed run days; a second season requires reinstallation.
- `wildlifePressure` is seeded by `seed`, `yearIndex`, `day`, `field.id` and a stable
  species index — replaying the same seed reproduces the same year, and a second year
  uses `yearIndex + 1` (same profile, new phase coordinate).
- No fixed-seed 365-day run was executed, so terminal-state reachability and the
  realised P&L are not claimed.

## Technical support vs economics

- **Technical support**: source-supported and internally consistent through
  exposure/reachability/execution/effectiveness; blocked from "fully functional" by
  the two High observability leaks (RAB-01/RAB-02) and the Medium threshold mismatch
  (RAB-03).
- **Economics**: unproven and currently mispriced. The published threshold and
  `netBenefitCentsPerAcre` do not match the per-day compounding settlement path, and
  rabbit has no long-lived control. No claim of profitability is made.

## Gate result

- **Settled and durable** — Pass in source (single ledger entry; state persists).
- **Repeatable and economical** — Not established. Source repeatability holds; economics
  not verified and currently inconsistent.
