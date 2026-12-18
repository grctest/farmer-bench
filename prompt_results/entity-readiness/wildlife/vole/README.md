# Vole vertebrate-pressure entity readiness — report index

Audit target: the single `vole` vertebrate pressure (Vole, peak day 30, spread 120,
vulnerability window days 0–365, 0.05 damage/animal-day) as simulated end to end
through a 365-day season.

## Overall verdict

**Partially functional.**

- **Technical support:** partially functional. The full seeded-pressure → threshold →
  live damage → control → observation → settlement loop is present and wired in current
  source. Two Medium and two Low defects remain; none blocks the core loop.
- **Economic viability:** **Not verifiable.** No paired careful-vs-control run or
  dispatcher probe was performed (operator forbids tests and runtime probes), so
  profitability of vole control is not established. Source-derived arithmetic is
  provided, but it cannot prove a seeded outcome.

## Analysis frame (source-only, not a runtime probe)

| Item | Value |
| --- | --- |
| Seed | `farmbench` (the fallback seed used by the three wildlife tools when no session seed is supplied). Arithmetic below is seed-independent because `uniform` returns a value in `[0,1)`. |
| Ruleset | Standard: no `strict` policy, default `field.wildlife.strictDamageGate` absent, default `CROP_STRESS_WEIGHTS`. |
| Opening scenario | One planted host field (alfalfa / corn / soybean, e.g. 40 acres), day 1–149 of yearIndex 0, no initial `field.wildlife` seam, adequate cash and owner hours. |
| Horizon | 365 days, yearIndex 0; a second season (yearIndex 1) is reasoned about statically for repeatability. |
| Runtime status | **Not re-probed.** Fixed-seed dispatcher probe skipped per operator instruction; no `bun test`, no live model/provider call. |

Prior report in this folder was treated as a **historical lead only**. All current
findings were re-derived from source. Evidence classes used: **source-verified**,
**committed-artifact**, **runtime-probed** (none), **historical**.

## Documents

| File | Stage / purpose |
| --- | --- |
| `stage-01-identity-profile.md` | Identity, profile constants and bounds |
| `stage-02-seeded-pressure.md` | Seeded seasonal `vole` pressure |
| `stage-03-threshold-floor.md` | Economic threshold floor |
| `stage-04-live-damage.md` | Live damage path into crop quality/lot |
| `stage-05-control-install.md` | `rodent_control` installation and suppression |
| `stage-06-observation-alerts.md` | Observation, status and alerts |
| `stage-07-failure-modes.md` | Rejections and recovery |
| `stage-08-profit-invariants.md` | Profit reconciliation, invariants, repeatability |
| `findings-and-fixes.md` | Ranked findings, exact fixes, regression scenarios, resolved items |
| `verification.md` | What was checked, what was not, evidence ledger |
