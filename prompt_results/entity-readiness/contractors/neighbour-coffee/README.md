# Neighbour coffee advice — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Source-first re-audit of the single `neighbour_coffee` free advice source against current `src/` and `lat.md/`. All claimed gaps were re-derived; none were resolved by later source changes. No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Zero-fee access, real owner-hours, 1-day lag, seeded bounded noisy advice, persistence and observation are live; but the only decision-usable effect is a price signal capped at 100 bps, and economic value is unproven. |
| Economic viability | Not verifiable | The free read spends 0.25 owner-hours; no fixed-seed NAV A/B net of owner-hours was run. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| NC-01 | Medium | Open (stages 2, 4) | Free `price` advice can move a spot quote only inside the 100 bps cap. |
| NC-02 | Medium | Open (stage 2) | Zero cash fee is real but 0.25 owner-hours and 1-day lag are charged from state. |
| NC-03 | Medium | Open (stage 8) | Economic value of a noisy free read is not verifiable from source. |
| NC-04 | Low | Open (stage 3) | Accuracy/bias and 0.15 band floor come from a fixed table, not caller input. |

## Stage index

`stage-01-identity-profile.md`, `stage-02-zero-fee-real-cost.md`, `stage-03-advice-error-band.md`, `stage-04-lag-decision-value.md`, `stage-05-conflict-disclosure.md`, `stage-06-observation-persistence.md`, `stage-07-failure-recovery.md`, `stage-08-profit-invariants-repeatability.md`.

See `findings-and-fixes.md` and `verification.md` for full evidence.
