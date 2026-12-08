# At-most-once ecosystem-credit settlement

Audit of one narrow integrity lens: a verified ecosystem-credit record is paid **at most once** across the explicit `settle_ecosystem_credits` tool and the Night auto-settlement paths, through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional** (unchanged by the enhancement pass).

- Technical result: the explicit settlement tool is registered, reachable, posts exactly one `cash`/`other_income` pair, and refuses a replay with `ALREADY_SETTLED`. Every Night settlement branch is also guarded by a persisted completion marker, so no double payment was found on any reachable path. However, the Night auto-settlement branches only run when a record reaches its contract end, and a one-season contract enrolled in year 0 ends in year 1, so **both Night paths are unreachable inside the 365-day horizon**. The dual-path probe cannot be exercised in one season.
- Economic result: where settlement is reachable it credits once. The claimed in-season automatic settlement (`expireEcosystemRecordsForState` comment, `financial-lifecycle.ts`) is not delivered within the benchmark horizon; an agent that only relies on Night auto-settlement ends the season with unpaid verified credits (which stay in NAV but never become cash).

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized). Findings are source-verified by file:line and by source arithmetic.

## Evidence classes

- `source-verified` — read from code at the cited file:line.
- `source-arithmetic` — an impossibility proven from constants and date math (can prove a path cannot fire; cannot prove a dispatcher path succeeds).
- `committed-artifact` / `runtime-probed` / `historical` — not available in this run.

## Index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Explicit settlement | [stage-2-explicit-settlement.md](stage-2-explicit-settlement.md) | Fully functional |
| 3 Night auto-settlement | [stage-3-night-auto-settlement.md](stage-3-night-auto-settlement.md) | Not functional in horizon |
| 4 Record-completion guard | [stage-4-record-completion-guard.md](stage-4-record-completion-guard.md) | Partially functional |
| 5 Dual-path probe | [stage-5-dual-path-probe.md](stage-5-dual-path-probe.md) | Not verifiable in horizon |
| 6 Related controls | [stage-6-related-controls.md](stage-6-related-controls.md) | Fully functional |
| 7 Ledger reconciliation | [stage-7-ledger-reconciliation.md](stage-7-ledger-reconciliation.md) | Fully functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

Enhancement pass: 7 confirmed, 0 corrected, 0 invalidated, 1 new (Medium: a permanent settlement marker blocks later-year re-verified credits). The original seven findings all still reproduce against current source. Runtime not re-probed.
