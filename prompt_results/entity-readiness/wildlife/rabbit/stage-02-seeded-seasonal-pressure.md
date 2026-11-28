# Stage 2: Seeded seasonal pressure

## Auditor stance

Seed `farmbench-audit-049-rabbit`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional; spec stale (WLD-rabbit-02 High).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `wildlife` stream | `wildlife.ts:203-208` | source-verified | field-addressed phase; fixed-seed reproducible |
| Seasonal curve | `wildlife.ts:216-221` | source-verified | `round(uniform × max(0,1−|day−60|/110) × 100)/100`, not prompt's 0.25-baseline form |
| Host gating | `wildlife.ts:202,212-215` | source-verified | non-host crop → 0 |
| Vulnerability | `wildlifeVulnerableOnDay` (`:412-424`) | source-verified | planted stand + days 0–90 |
| Doc parity | `lat.md/precision-agronomy.md:69-71` | source-verified | triangular band, no baseline |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Pure helpers; only three wildlife tools provider-visible (Stage 1). |
| Reachable | `wildlifeObservation` calls `wildlifePressure` (`wildlife.ts:233`); scout exposes it. |
| Executed | Scout handler (`tools/registry/wildlife.ts:34-98`) draws noisy values and appends bounded record. |
| Effective | Hidden draw drives `wildlifeFieldFactor` (`:438`); noisy observation drives alerts/status only. |
| Observable/recoverable | Noise clamped 0.5–2 (`:246-248`), values 0–1 (`:250-257`); all-zero truth stays zero (`:234-239`). |
| Settled/durable | Pure function of seed/day/year/field/index; no stored pressure. |
| Repeatable/economical | Deterministic by construction; no run executed. |

## Stage-specific arithmetic

At `day = 60` band = 1.0 → pressure = seeded draw rounded to 2 dp. At `day = 170`: `1 − 110/110 = 0`; the vulnerability window ends earlier (day 90), so damage stops at day 91 regardless of the curve. The prompt's 0.25 baseline would fabricate year-round rabbits, contradicting `lat.md/precision-agronomy.md:71`.

## Stage findings and fixes

WLD-rabbit-02 (High). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: fixed-seed day-60 host-field pressure equals seeded draw rounded to 2 dp.
- Negative: day 91+ or non-host field pressure exactly 0 for damage purposes.
- Probe status: **not run**.
