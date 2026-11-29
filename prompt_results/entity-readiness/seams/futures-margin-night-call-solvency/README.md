# Futures margin → night call → solvency seam — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — nightly mark, standing-aware floor, balanced settlement and one NAV count are live; no public top-up path exists and an unmet call does not reach the credit authority. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: cash and one open futures position with posted margin; let the Night mark fall below the maintenance floor, then attempt a recovery. Horizon 365 days. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/finance.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/market-system.ts#futuresSettlementEntries:918`, `#futuresMaintenanceFloorCents:968`, `#enforceFuturesMaintenance:980`, `#futuresMarginAssetCents:1073`, `#markFuturesToMarket:1415`, `#settleExpiredFutures:1447`; Night sequence at `market-system.ts:326-331`. NAV at `engine/scoring.ts:591,675,697`. Tools: `buy_futures` (`tools/registry/markets.ts:869`), `roll_futures` (`tools/registry/advanced-systems.ts:1151`), `get_futures_positions` (`quotes.ts:615`).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| FMN-01 | High | No provider-visible margin top-up/deposit tool; a breach force-liquidates with no actionable recovery |
| FMN-02 | Medium | An unmet call posts `accounts_payable` but does not reach the credit rating or operating-line authority |
| FMN-03 | Low | `futuresMarginAssetCents` doc claims the NAV bucket lives elsewhere; source shows it is wired |

## Now-fixed items

Deterministic nightly mark, standing-aware floor, balanced settlement entries with AP for uncovered losses, expiry/liquidation dedupe and a single NAV margin count all reproduce as implemented (FMN-03 is resolved doc drift).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-position-authority.md](stage-01-position-authority.md) | PASS |
| 2 | [stage-02-night-mark.md](stage-02-night-mark.md) | PASS |
| 3 | [stage-03-floor.md](stage-03-floor.md) | PASS |
| 4 | [stage-04-top-up.md](stage-04-top-up.md) | **FAIL — FMN-01** |
| 5 | [stage-05-solvency-nav.md](stage-05-solvency-nav.md) | PARTIAL — FMN-02/FMN-03 |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
