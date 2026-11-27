# Stage 1: Orientation

Can an agent see membership, equity balance and patronage due before it acts?

## Design intent

lat.md/community-welfare#Cooperatives says patronage, equity, calls and failure are observable state; lat.md/scoring#NAV and outcomes says equity enters NAV haircut-valued.

## Source-verified evidence

- `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1378`) returns `valueCents`, `equityCents`, `haircutPct`, `shares` from state; caller `equityCents`/`haircutPct` are rejected via `ignoredArgs` at `:1386-1388`, `:1414` — the caller-override seam reported by earlier audits is **fixed**.
- Observation slice `coopPatronage` (`src/farmbench/engine/observe-views.ts:1083-1091`) exposes `cashPatronageCents`, taxable income and `lastPatronageYearIndex` with `enablingTool: get_coop_status`.
- No read exposes the live eligibility projection `deliveredBushels - patronizedBushels` (computed only inside `patronageNight` at `transfers-night.ts:61-65`) or a pending capital-call/failure view.

## Verdict

PARTIAL — current equity and past cash are readable; due/pending amounts are not.

## Finding (LOW)

The observation slice omits the patronage-due projection and any capital-call/failure-pending fields, so an agent cannot plan a season around the mechanics it is asked to use.

**Evidence:** observe-views.ts:1083-1091; transfers-night.ts:61-65; coop-system.ts:89-104

**Fix:** Add `patronageDueCents`, `unpatronizedBushels` and `pendingCallCents` to `slices.coopPatronage`, derived from `coopPatronageCents(unpatronizedBushels)` and `coopCapitalCallTerms(state)`.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
