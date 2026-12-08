# Verification — Row-crop tractor (300 hp)

## Method

Source-first audit of the current tree. I read the catalog row and starting fleet, machinery engine and Night system, acquisition, calibration, fuel pricing, repair, configure, auction, scheduler gates, scoring and invariants. `lat.md` was design intent only. Nothing outside the output directory was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `fuel-pricing.ts`, `calibration.ts`, `scenario.ts`, `crop-completion.ts`, `storage-logistics.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery/hire-contractor.ts`
- `src/farmbench/engine/scoring.ts`, `state/invariants.ts`, `ledger.ts`, `effects.ts`
- `lat.md/machinery-labor.md` (intent only)

## Evidence classes used

- source-verified: all material claims.
- committed-artifact, runtime-probed, historical: none.

## Claims not verified

- 365-day profitability/repeatability.
- RNG breakdown/auction outcomes.
- Whether automatic lay-up drives cash negative in a real run.
- The economic ranking of new vs used vs lease.

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. No runtime success is claimed.

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 | Resolved per prompt; not re-reported |
| COMMON-08 | Resolved (`machinery-logistics.ts:1441-1574`) |
| Invariants at boundaries | Resolved (`effects.ts:115`) |
| F-EQ-02 | Resolved (`machinery-system.ts:672-674`) |
| Starting fleet, certification, 21-day lead | Source-verified as claimed |
| F-EQ-03 | Remains open (`machinery.ts:790-801`) |

## Uncertainties

- The 6-exposure cap could not be found under any name; recorded as an absence.
- "5 L reserve" is a machine-tank pickup floor.

## Enhancement pass (2026-12-08)

Re-derived every finding from current source with no runtime probe (no `bun test`, harness, provider or lat CLI). Fixed setup if runtime is ever used: seed 42, current ruleset, "standard diversified farm", 365 days.

Source-verified re-checks:

- RC300-01: `applyMachineColdExposure` (`machinery-system.ts:2534-2611`) still has only the decay counter (`:2574-2592`); no annual cap exists.
- RC300-02: `automatic = true` (`:2405`), unchecked 8,500¢ post (`:2457-2474`), `MACHINE_LAY_UP_COST_CENTS` (`:2318`).
- RC300-03: new-unit stamp `costCents` (`tools/registry/machinery.ts:1163-1181`), NAV from resale (`scoring.ts:574-577`), sale quote via `realisticResaleValueCents` (`machinery.ts:565-580,1765,1773-1778`).
- RC300-04: `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`), refusal (`machinery.ts:842-854`), horizon guard (`machinery.ts:959-974`, day 344 is the last legal order day for the 21-day lead), no seeded worker or `operatorQualifiedTiers`.
- RC300-05: `checkMachineConfigure` (`machinery.ts:832-961`), minimum-power gate only (`:896-910`).
- RC300-06: `:1166`, `:2323`, `:2404`, `:2614` are private; `createMachinerySystem` (`:259`) and `MACHINE_LAY_UP_COST_CENTS` (`:2318`) are exported.
- RC300-07: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), consumed at `machinery-system.ts:449-451`.
- RC300-08: recorded-only set (`hire-contractor.ts:60-64`), expense-only haul path (`:1085-1097,1166-1174`).
- Stage 12 arithmetic: the used 300 hp unit (8,400,000¢) mints at ~3,480,000¢ (16,000,000 × 0.58 × 0.5 × 0.75), a ~59% paper loss; the earlier ~4.6M¢ / ~45% stopped before the haircut. Stage 12 was corrected in place.

Could not be re-verified (runtime): profitability/repeatability, RNG outcomes, negative-cash outcome of automatic lay-up, economic ranking. They keep their original evidence class ("runtime not re-probed").

Queries used: `read` of `machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `scenario.ts`, `scoring.ts`, `transaction-friction.ts`, `tools/registry/machinery.ts`, `catalog/data/equipment.json`; `grep` for `COLD_WEAR_MULTIPLIER`, `exposureCount|coldExposure`, `dieselQuoteCentsPerL`, `USED_MACHINE_SALE_HAIRCUT_PCT|appraisalResaleCents`, `operatorQualifiedTiers`, `row_crop_tractor_300`, `machineSaleQuoteCents|machineBookValueCents`.

Evidence-class summary: source-verified for every re-checked claim; committed-artifact for catalog literals; runtime-probed none; historical none. Counts: 8 confirmed, 0 corrected, 0 invalidated, 0 new.
