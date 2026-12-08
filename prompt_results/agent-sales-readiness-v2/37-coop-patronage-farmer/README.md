# 37 - The co-op patronage farmer

Scope: co-op membership, patronage split (half cash / half equity), NAV haircut,
capital calls and co-op failure write-down, traced through the public tool
surface over a 365-day season.

Fixed evidence setup (per audit brief): seed 42, current ruleset, opening
scenario "standard diversified farm", horizon 365 days. No dispatcher probe was
run, so runtime behaviour is **not re-probed**; all claims are source-derived.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional; re-verification did not change it)

Enhancement pass: 7 original findings re-verified against current source - 5 confirmed, 2 corrected (F37-02 scope, F37-07 partial), 0 invalidated, 1 new (NEW-01, Low). See findings-and-fixes.md.

- Technical support: **Partial.** Membership, delivery, patronage posting,
  capital calls, default handling and failure write-down all have live tools and
  Night callers. The year-end patronage distribution in `patronageNight` is
  structurally unreachable because the only delivery writer also marks every
  bushel patronized.
- Economic result: **Partial.** Patronage cash and allocated equity are real at
  delivery, the 15% equity haircut is applied in NAV, and a capital call really
  moves cash into equity. The advertised year-end cash/equity distribution and
  the retained-margin deduction are not live.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 4 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial (patronage due not exposed) |
| 2 Split | [stage-2-split.md](stage-2-split.md) | Functional at delivery; Night split dead |
| 3 NAV haircut | [stage-3-nav-haircut.md](stage-3-nav-haircut.md) | Functional |
| 4 Night posting | [stage-4-night-posting.md](stage-4-night-posting.md) | Wired but unreachable |
| 5 Capital calls | [stage-5-capital-calls.md](stage-5-capital-calls.md) | Functional (minor defects) |
| 6 Failure | [stage-6-failure.md](stage-6-failure.md) | Functional |
| 7 Tools | [stage-7-tools.md](stage-7-tools.md) | Functional |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Partial |

Method, queries and evidence classes: [verification.md](verification.md).

Design references: `lat.md/community-welfare.md#Cooperatives`,
`lat.md/marketing-channels.md`, `lat.md/finance.md`,
`lat.md/finance-night.md`, root `README.md`.
