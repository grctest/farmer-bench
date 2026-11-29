# Paid weather service — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Source-first re-audit of the single `paid_weather_service` provider against the current `src/` tree and `lat.md/`. Every claimed gap was re-derived; this re-run found that a fresh paid frost read now gates harvest work orders, so PW-01 is downgraded and partially resolved. No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Profile, fidelity chain, freshness, idempotency and a live harvest frost gate are present; but paid weather reads still produce no decision-usable delivered signal and storm/heat alerts remain advisory-only. |
| Economic viability | Not verifiable | The 2,000¢ per-visit fee and separate 18,000¢ subscription are state-derived; no fixed-seed avoided-loss A/B was run. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| PW-01 | Medium (was High) | Partially resolved | Paid frost advice now gates `harvest` work orders (`FROST_RISK`); storm/heat alerts still do not gate work. |
| PW-02 | Medium | Open (stages 2, 7) | Weather topics stage no delivered signal; all weather reads are `decisionUsable:false` with no `signalRef`. |
| PW-03 | Medium | Open (stage 6) | 2,000¢ is a per-visit fee while `weather_premium` is a separate 18,000¢ subscription. |
| PW-04 | Low | Open (stage 7) | Fidelity chain tightens the published band, not the physical risk rate. |

## Stage index

`stage-01-identity-discovery.md`, `stage-02-does-vs-records.md`, `stage-03-best-time.md`, `stage-04-worst-time-lag.md`, `stage-05-booking-capacity.md`, `stage-06-pricing-reputation.md`, `stage-07-quality-gates.md`, `stage-08-cancellation-failures.md`, `stage-09-interactions.md`, `stage-10-settlement-nav.md`, `stage-11-standing-reputation.md`, `stage-12-profit-repeatability.md`, `stage-13-invariants-durability.md`.

See `findings-and-fixes.md` for full evidence and `verification.md` for the probe record and now-fixed items.
