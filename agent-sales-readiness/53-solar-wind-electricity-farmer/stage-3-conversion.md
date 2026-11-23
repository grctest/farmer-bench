# Stage 3 — Conversion

`convertFieldToEnergy` is a genuine, multi-seam state mutation: it charges capital to the ledger, records a decommission liability, creates a NAV-bearing structure, marks the field with `energyUse`, and stores a metered-capacity `EnergySite`. The suspected "advisory-only" seam is false at the code level. The blocker is economic reachability at seed 1: the mutation rejects with `INSUFFICIENT_FUNDS` because the sole 40-acre field needs 36,000,000 cents (solar) or 56,000,000 cents (wind) against 10,000,000 cents cash plus a 5,000,000-cent line.

## What works

- Real mutation and balanced postings: `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:390-521`) posts capital as `equipment` debit / `cash` credit (`:425-433`) and decommission as `losses` debit / `accounts_payable` credit (`:434-450`), then recomputes `finance.cashCents` from the ledger (`:493-496`). Cash really moves.
- The field is taken out of cropping via `energyUse` (`:466-474`); the agronomy system skips such fields (`src/farmbench/engine/agronomy.ts:559,1367`), and other entry points refuse them (`registry-work-orders.ts:187`, `field-work.ts:1058`, `transplants.ts:201`). [[lat.md/enterprise-economics]]
- A NAV-bearing structure is appended with 60% resale value (`:481-491`; `DIVERSIFIED_RESALE_SHARE = 0.6` at `:173`), and an `EnergySite` records `capacityKw`/`performanceRatio` from `ENERGY_METER_PROFILES` (`:451-465`, profile at `:83-91`). NAV picks up structure resale and subtracts obligations (`scoring.ts:343-346,369-370,758-763`).
- Guards are correct: unknown technology → `VALIDATION_ERROR` (`:396-397`), cropped field → `FIELD_HAS_CROP` with `enablingTool:'terminate_crop'` (`:401-407`), already converted → `ALREADY_CONVERTED` (`:408-410`), record cap → `RECORD_CAP_EXCEEDED` (`:412-414`). Live caller is the `convert_field_to_energy` tool (`diversification.ts:84-89`), registered at `registry.ts:168`.

## What is broken or missing for an AI agent

- **F-01 — unreachable at seed 1 (probe-confirmed).** Capital is `field.acres * economics.capitalCentsPerAcre` (`:415`) with a hard `state.finance.cashCents < capitalCents` rejection (`:416-418`). Seed-1 opening probe: one field `F-001`, 40 acres, cash 10,000,000, operating line 5,000,000. Solar needs 36,000,000; wind 56,000,000. `borrow_operating_line 5,000,000` succeeded (maxing the line to 15,000,000) but is still far short; `request_credit`/`request_emergency_micro` returned `VALIDATION_ERROR`. Both `convert_field_to_energy solar` and `wind` returned `INSUFFICIENT_FUNDS`. The agent cannot perform its defining action on the required seed.
- **No enabling capital tool is advertised with the rejection.** The failure data is only `{ technology }` (`diversification.ts:96-100`) — unlike `FIELD_HAS_CROP`, which names `terminate_crop`. An agent gets no hint about how (or whether) to raise capital.
- **Conversion price and decommission share are fixed constants with no catalog-backed calibration** (`ENERGY_ECONOMICS` at `:72-80`, `DIVERSIFIED_DECOMMISSION_SHARE` at `:175`), with no `source-register` entry traced for them; [[lat.md/catalog-domains]].

## How to fix

- Add a reachable capital path (term loan / equity / investor tool) or scale per-acre capital to the published opening, or add a fixed-seed energy scenario with sufficient cash; then assert in a probe that seed 1 can convert one field.
- Return `enablingTool` and the shortfall (`requiredCents`, `cashCents`, `maxLineCents`) in the `INSUFFICIENT_FUNDS` data so the agent has a recovery path.
- Register the energy economics constants in the provisional/source register and cite them from [[lat.md/enterprise-economics]].

## Evidence

Source-verified: `diversified-enterprises.ts:72-91,173,390-521`; `agronomy.ts:559,1367`; `scoring.ts:343-346,758-763`; `diversification.ts:84-100`; `registry.ts:168`. Seed-1 dispatcher probe: `convert_field_to_energy solar|wind` → `INSUFFICIENT_FUNDS`; opening cash 10,000,000, line 5,000,000, field 40 acres. Unit tests `tests/unit/engine/diversified-enterprises.test.ts:52-66` and `w8-environmental-readiness.test.ts:217-258` exercise conversion on synthetic rich state. Wiki: [[lat.md/enterprise-economics]], [[lat.md/catalog-domains]].
