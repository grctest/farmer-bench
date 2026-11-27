# Stage 5 — Outcome

Intent: a fixed-seed year must show non-zero cash, NAV and standing with no repeat-day mint (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `... --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — every attempt aborted before dispatch with injected `EIO` on a CLI command module. No cash/NAV number is claimed.

**Source symbols inspected:** ledger writers (`engine/diversified-enterprises.ts:499-524`), `accountBalanceCents` (`:548`), `adjustNeighbourStanding` (`:525-530`), `MAX_AGRITOURISM_EVENTS=40` / `MAX_AGRITOURISM_HEADS_PER_DAY=80` / `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY=8` (`:254-262`), `tools/registry.ts:187` registration.

- Code-level outcome: each successful event posts cash, `other_income`, `custom_work`, a standing delta and a persisted event row (`:531-555`). NAV folds cash and the ledger accounts through the standard scoring pass; no separate cash-free revenue shortcut exists in this path.
- Repeat-day guard: daily events accumulate `bookedHeads`/`bookedOwnerHours` (`:452-466`) and are bounded by 80 heads / 8 hours; total events cap at 40 (`:485-487`). Repeated same-day calls cannot mint beyond those caps, though multiple distinct offerings can pay on the same day up to the caps by design.
- No committed counterfactual lens for agritourism was found in `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`); the only runtime evidence available would be the blocked CLI probe.

**Verdict:** `works` in code; no runtime proof captured (F-04, Medium).

**Findings:** F-01, F-04.
