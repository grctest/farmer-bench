# Stage 7 — Profit

**Prompt requirement:** does a fixed-seed 365-day year reward avoiding smoke and punish ignoring it, or is smoke inert for bees?

## What works

- Smoke is **not inert**: it suppresses forage/nectar (`bees.ts:939-962`), lowers pollination `feeFactor` (`:1325-1335`), accumulates taint that downgrades honey and NAV (`bees-winter-storage.ts:87-100`; `scoring.ts:343-349`), and applies a small colony health debit (`:93-99`). Seed-1 smoke frequency (182 restricted days) makes these effects large.
- Honey grade and harvest paths settle to cash, and the reference-year profitability flags are recomputed against profit (`docs/reference/scripted-year-baseline.json`; [[lat.md/scoring#NAV and outcomes]]).

## What is broken / missing for an AI agent

- **The consequence is not avoidable.** Taint is driven by the exogenous daily smokeIndex and has no clearing/covering lever (stage 4), so every seed-1 apiary ends with badly downgraded honey regardless of skill. "Reward avoiding smoke" fails because the agent cannot avoid it.
- There is no smoke-aware lifecycle driver or paired counterfactual: `apiary_season_loop` is inspect-only (`runner/lifecycle-drivers.ts:765-772`), the reference-year mechanic scenarios contain no smoke/honey case, and `environmental_steward/neglect` drivers do not transform apiary smoke/grade state (`runner/lifecycle-drivers-environmental.ts:126-154`).
- With taint saturating, the `honey_grade` NAV lens (direct field override in scoring tests, `environmentalLensCounterfactual` `:66-82,98-115`) proves only that grade affects NAV, not that smoke management does.
- README profit figures disagree with the committed baseline (doc drift).

## How to fix

1. Add a `smoke_response` driver with covered/uncovered or harvested/unharvested arms; publish a seed-1 counterfactual showing the careful arm retains more grade-A honey and higher NAV.
2. Implement a real mitigation lever (stage 4) before claiming "avoiding smoke" is rewarded.
3. Add a reference-year smoke/honey mechanic scenario and align README figures.
