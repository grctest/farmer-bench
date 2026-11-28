# Audit pack index — flower holiday-demand farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: seeded seasonal price pulses create holiday flower demand spikes, but daily capacity and perishability decide realized proceeds and unsold inventory.

**Verdict: PARTIAL.** Seeded evening closes, flower-specific holiday pulses, bunch capacity and nightly write-down are all live in source. The remaining gaps are uncalibrated pulse literals, a read-only provenance helper, sale-time expiry driven by a nightly flag, and proxy-only season evidence.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced. Stage docs quote the committed seed-3 proxy delta and label it as such.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Seeded daily path | [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md) | works |
| 3 Holiday pulse | [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md) | works / uncalibrated |
| 4 Price profile state | [stage-4-price-profile-state.md](stage-4-price-profile-state.md) | works / provenance advisory |
| 5 Daily capacity | [stage-5-daily-capacity.md](stage-5-daily-capacity.md) | works |
| 6 Unsold perishability | [stage-6-unsold-perishability.md](stage-6-unsold-perishability.md) | works at Night / sale-time advisory |
| 7 Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | proxy-only evidence |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 5 findings (1 High / 3 Medium / 1 Info), plus now-fixed items.

## Grounding docs

`lat.md/events-markets.md#Markets and risks#Markets and prices`, `lat.md/events-markets.md#Markets and risks#Market report rhythm`, `lat.md/marketing-channels.md#Marketing channels`, `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`, `lat.md/flowers.md#Catalog identity and units`.
