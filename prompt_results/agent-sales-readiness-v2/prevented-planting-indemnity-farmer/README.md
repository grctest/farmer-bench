# Prevented-planting indemnity farmer — audit index

**Lens:** APH yield history, premium subsidy shares and prevented-planting notice/dedupe rules settle a single honest indemnity after a weather-caused planting failure.
**Verdict:** Partially functional. Technical support is largely wired (catalog-bound APH at enrolment, subsidy split, notice gates, dedupe key, one Night cash posting); the documented `aphYieldFromHistory` averaging/backfill helper has no live caller, and no runtime probe was authorized. Economic viability was not re-probed; the published reference year is unprofitable on seed 1.

## Evidence posture

- Source-verified by direct reads of `lat.md/` design docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No live model provider, no `bun test`, no full check chain, and no public-dispatcher probe were run (no explicit operator authorization).
- Persona parameters recorded for any future evidence: `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days. No seed-derived result is claimed in this audit.
- One design doc, `lat.md/navigation.md`, could not be opened (filesystem `Input/output error`); it is listed in the verification limits of scenario audits, not treated as evidence.

## Stage documents

1. [Orientation](stage-1-orientation.md) — status exposure of APH, coverage ladder, subsidy split, filing deadlines.
2. [APH authority](stage-2-aph-authority.md) — `aphYieldFromHistory`, backfill, and caller-yield rejection.
3. [Premium split](stage-3-premium-split.md) — `insurancePremium` / `insuranceSubsidyCents` and published rates.
4. [Dedupe](stage-4-dedupe.md) — `preventedPlantingClaimKey` across a multi-day event.
5. [Outcome](stage-5-outcome.md) — one real Night posting, unfiled/duplicate paths pay nothing.

## Cross-cutting references

- [Findings and fixes](findings-and-fixes.md) — severity-ranked defects with exact symbol-level fixes.

## Top findings (summary)

| ID | Severity | Finding |
|---|---|---|
| INS-01 | High | `aphYieldFromHistory` has zero callers; documented 4–10-year averaging/backfill is not wired into policy APH. |
| INS-02 | Medium | `get_insurance_status` exposes a scalar catalog APH, not the documented history ladder, so an agent cannot audit the guarantee basis. |
| INS-03 | Low | Claim filing writes the dedupe marker into `programsState.funds` (a money-shaped map), conflating claim keys with balances. |
