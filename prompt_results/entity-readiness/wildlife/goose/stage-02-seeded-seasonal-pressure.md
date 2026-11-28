# Stage 2: Seeded seasonal pressure

## Auditor stance

Seed `farmbench-audit-049-goose`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional; spec stale (WLD-goose-02 High).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `wildlife` stream | `wildlife.ts:203-208` | source-verified | field-addressed phase; fixed-seed reproducible |
| Seasonal curve | `wildlife.ts:216-221` | source-verified | `round(uniform × max(0,1−|day−120|/90) × 100)/100`, not prompt's 0.25-baseline form |
| Host gating | `wildlife.ts:202,212-215` | source-verified | non-host crop → 0 |
| Vulnerability | `wildlifeVulnerableOnDay` (`:412-424`) | source-verified | planted stand + days 0–150 |
| Doc parity | `lat.md/precision-agronomy.md:69-71` | source-verified | triangular band, no baseline |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Pure helpers; only the three wildlife tools are provider-visible (Stage 1). |
| Reachable | `wildlifeObservation` calls `wildlifePressure` internally (`wildlife.ts:233`); scout exposes it without hidden state. |
| Executed | Scout handler (`tools/registry/wildlife.ts:34-98`) draws noisy values and appends a bounded record. |
| Effective | Hidden draw drives `wildlifeFieldFactor` (`:438`); noisy observation drives alerts/status only (`:250-257`). |
| Observable/recoverable | Noise clamped 0.5–2 (`:246-248`), values clamped 0–1 (`:250-257`); all-zero truth stays zero (`:234-239`). |
| Settled/durable | Pressure is a pure function of seed/day/year/field/index; no stored pressure to duplicate. |
| Repeatable/economical | Deterministic by construction; no run executed. |

## Stage-specific arithmetic

At `day = 120` the band is 1.0 → pressure = seeded draw rounded to 2 dp. At `day = 30`: `1 − 90/90 = 0`. At `day = 210`: `1 − 90/90 = 0`, so out-of-band days are zero from the curve even though the vulnerability window extends to 150. The prompt's 0.25 baseline would keep geese present year-round, contradicting `lat.md/precision-agronomy.md:71`.

## Stage findings and fixes

WLD-goose-02 (High): correct prompt/docs, not the engine. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: fixed-seed day-120 host-field pressure equals the seeded draw rounded to 2 dp.
- Negative: day ≥210 or non-host field pressure is exactly 0.
- Probe status: **not run**.
