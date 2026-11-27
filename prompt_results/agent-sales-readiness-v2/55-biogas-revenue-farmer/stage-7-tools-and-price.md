# Stage 7 — Tools and price

The diversified tool group is registered, phase-gated and schema-exposed, and no biogas tool accepts a price — engine authority holds. The residual is feedback: ignored price keys are not echoed (unlike land/structure/power sales) and there is no quote read, so an agent cannot learn the flat-payout contract from tool results.

## What works

- `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:38`) is spread into the registry at `src/farmbench/tools/registry.ts:172`; `build_digester`, `settle_biogas_revenue` and `apply_digestate` are orders 133/134/135 and phase `M/A/E` (`:245-323`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- The handlers take state/clock and only `fieldId` for digestate; they read no `priceCents`/`revenueCents`, so a caller cannot override the flat payment or digestate value (`src/farmbench/engine/diversified-enterprises.ts:826-1122`).
- `get_enterprise_status` exposes per-digester capital and annual revenue plus `energyEconomics` (`:353-364`), giving a read-side quote substitute. [[lat.md/tool-domains#Schema fallbacks]]
- Result codes are engine domain codes with enabling tools (`SCALE_NOT_MET`, `PRECONDITION_FAILED`, `ALREADY_SETTLED`, `NO_DIGESTATE_INPUT`); `DOMAIN_REJECTION_CODES` map them to `rejected` status.

## What is broken or missing for an AI agent

- **F-06:** `priceCents` is a permitted generated-schema key (`src/farmbench/tools/input-schema-fallbacks.ts`), but the biogas handlers neither reject it nor echo an `ignoredArgs` field, so a caller gets `OK` with no indication its price was discarded (contrast `sell_power_export` at `diversification.ts:179-183`).
- No `digesterQuoteCents` read tool exists; the agent must call `get_enterprise_status` and infer the one-season payback.
- `apply_digestate` has no `dry_run`, so the soil effect cannot be previewed before committing the bounded lot.

## How to fix

1. Echo `ignoredArgs` for price-like keys on all three biogas tools, or reject them with a dedicated code.
2. Add a `digesterQuoteCents`/`navDeltaCents` read field to `get_enterprise_status` (partly present) and a `dry_run` for digestate.
3. Add a spoofed-price regression test asserting zero cash delta.

## Evidence

`src/farmbench/tools/registry/diversification.ts:38,245-323,353-364`; `src/farmbench/tools/registry.ts:172`; `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`; [[lat.md/tool-domains#Result codes]] Probe unavailable (EIO), see F-10.
