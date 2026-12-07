# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | tools registered |
| Reachable | Explicit yes; Night no | `ecosystem-markets.ts:623-635` |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Explicit yes | `advanced-systems.ts:1828-1845` |
| Observable | Yes | tool data and notices |
| Settled/durable | Yes | note persisted |
| Repeatable/economical | Partial | Night auto-settlement does not pay within the season |

## Evidence summary

- No double-credit path was found: all settlement branches check a completion marker before posting, and two of three set terminal or typed state.
- The Night auto path cannot run in a 365-day season (F-05-1), so the season shows at most the explicit settlement of each record.
- The explicit path is idempotent and posts a single balanced pair.

## Verdict

**Partially functional.** At-most-once holds where settlement is reachable, but the dual-path settlement guarantee is not exercised in the benchmark horizon, and the typed once-key documented in `lat.md/marketing-channels.md#Ecosystem markets` exists only on one of three paths.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: not re-probed.
