# Paid-information-portfolio farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench`.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Sensors, subscriptions, advice and strip trials are state-bound, catalog-priced and once-charged; fidelity multipliers really reach scouting noise, advice noise and trial noise. The information edge has no engine-settled marketing payoff, and the strip-trial variety recommendation is written but never read by the planting handler.
- **Economic viability: Not established.** No fixed-seed 365-day run was executed; the information spend versus realized gain was not measured.

Finding counts: Critical 0, High 0, Medium 1, Low 1.

## Index

| Document | Scope |
| --- | --- |
| [01-portfolio-purchase.md](./01-portfolio-purchase.md) | Stage 1: sensors/feeds cost cash and bind |
| [02-fidelity.md](./02-fidelity.md) | Stage 2: each asset tightens only its band |
| [03-forecast-skill.md](./03-forecast-skill.md) | Stage 3: submitted forecast scored against realised |
| [04-trial-inference.md](./04-trial-inference.md) | Stage 5/4: strip-trial confidence interval into a decision |
| [05-settlement.md](./05-settlement.md) | Stage 5: costs and decisions post once, NAV reconcile |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

The prompt's guard says the single `infoEconomyToolEntries` registry view, catalog-priced state-bound purchases, centralized fidelity and strip-trial Night settlement are resolved; current source confirms each. F110-01 is re-derived below as INF-01 with current evidence.
