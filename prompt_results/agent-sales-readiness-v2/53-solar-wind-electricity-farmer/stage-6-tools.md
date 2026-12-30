# Stage 6 — Tools

**Question:** call `diversificationToolEntries` entries through the dispatcher;
confirm a caller-supplied price is rejected and the engine-derived quote is used.

## Docs

- `lat.md/enterprise-economics.md` (Diversified enterprises) — lists
  `offer_agritourism`, `convert_field_to_energy`, `settle_energy_contracts`,
  `build_digester`, `settle_biogas_revenue`, `apply_digestate` and
  `get_enterprise_status`.
- `lat.md/tool-plumbing.md` — the dispatcher envelope and argument handling
  (validation vs ignored-argument disclosure).

## Source trace

- `diversificationToolEntries` —
  `src/farmbench/tools/registry/diversification.ts:176`; spread into the
  registry in `src/farmbench/tools/registry.ts:196`.
- Energy entries: `convert_field_to_energy` (`:218`),
  `settle_energy_contracts` (`:289`), `sell_power_export` (`:337`),
  `settle_power_export` alias, `get_enterprise_status` (`:460`), and
  `retire_enterprise` (`:701`).
- Caller-price authority: `assertSourceDerivedArgs`
  (`src/farmbench/runner/dispatcher.ts:164`) over
  `REJECTED_PRICE_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:941`).
- `convert_field_to_energy` uses a hand-written closed schema
  (`diversification.ts:229`) because the generated fallback omitted the
  `technology` key.

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

| Call | Result |
|---|---|
| `get_observation` | `OK` — energy quotes present |
| `convert_field_to_energy {fieldId, technology, acres}` | `OK` — capital debited |
| `convert_field_to_energy` replay | `ALREADY_CONVERTED` |
| `get_enterprise_status` | `OK` — contract terms + site status |
| `settle_energy_contracts` at day 1 | `NOT_DUE` |
| `settle_energy_contracts {priceCents: 1}` at day 365 | `OK` — revenue 69,984c, `ignoredArgs: ["priceCents"]` |
| `settle_energy_contracts` replay | `ALREADY_SETTLED` |
| `settle_energy_contracts {priceCentsPerKwh: 1}` at day 365 | `VALIDATION_ERROR` (additional property) |
| `sell_power_export` (no price) | `OK` — 8,749 kWh @ 8c, `ignoredArgs: []` |
| `retire_enterprise {target: "energy"}` | `OK` — 90,000c decommission paid |

## Verdict

**Pass.** All energy entries are exposed and reachable through the dispatcher;
caller-supplied prices cannot change the settled quote. Two price key spellings
are rejected at schema validation and the generic `priceCents` alias is
accepted but explicitly echoed in `ignoredArgs`.

## What works

- Engine-derived quote is authoritative: the `priceCents: 1` probe still paid
  the engine's 69,984c.
- `sell_power_export` ignores caller quantity/price and settles the meter.
- Every energy tool returns an actionable code with `enablingTool` on refusals.

## What is broken/missing and fix

- **F-53-4 (low):** `revenueCents` is in the accepted closed-key list and is
  dropped without appearing in `ignoredArgs`. Fix by adding it to
  `REJECTED_PRICE_ARG_KEYS` or removing it from the generated fallback keys for
  `settle_energy_contracts`.

