# Stage 5 - Solvency

`applyOverdraftDistress` and the NAV basis agree on a terminal outcome with no
free cash: the distress fee is a real cash debit, posted once per year, and NAV
is computed from the ledger.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Distress gate | cash < 0 AND debt >= operating line | source-verified `src/farmbench/engine/credit.ts:579-593` |
| Day counter | `negativeCashDays >= 3` | source-verified `credit.ts:442-449`, `:591-593`; `src/farmbench/engine/finance/lending-night.ts:183-200` |
| Fee | 10,000c debit `fines` / credit `cash`, balanced | source-verified `credit.ts:442`, `:596-615` |
| Once per year | `distress_fee:<yearIndex>` marker | source-verified `credit.ts:448`, `:595-599`, `:624-631` |
| Rating effect | `applyRatingEvent(rating, 'overdraft')` written inline | source-verified `credit.ts:624-631` (duplicates `applyCreditRatingEvent`, F4) |
| Notice | `OVERDRAFT_DISTRESS`, enabling tool `get_lender_status` | source-verified `credit.ts:632-649`, `src/farmbench/engine/observe-alerts.ts:3851` |
| Night caller | `covenantsNight` -> `applyOverdraftDistress` | source-verified `lending-night.ts:155-172` |
| NAV basis | `computeNav(state).total` reads cash and ledger obligations | source-verified `src/farmbench/engine/scoring.ts:1063-1068`, `:800-880` |
| Covenant check | uses the same NAV | source-verified `lending-night.ts:167-169` |

## Trace

Each Night: covenants -> operating-line rollover -> overdraft distress. If the
gate holds and the year marker is absent, the fee posts to the ledger, cash is
re-read from the ledger, the rating marker is rewritten and a notice emitted.
`negativeCashDays`/`insolventDays` are then advanced from the post-fee state
(`lending-night.ts:176-200`) and covenants read `computeNav(...).total`.

## Gates

- Exposed: **pass** - Night system.
- Reachable: **pass** - sustained negative cash at the line.
- Executed: **pass** - one balanced posting per year.
- Effective: **pass** - the fee worsens cash and the rating; no cash is created.
- Observable: **pass** - notice plus lender status.
- Durable: **pass** - the marker is persisted in the applications seam.
- Repeatability: **pass** - the year marker means a second Night in the same
  year cannot compound the fee. CLN-01 (overnight distress-fee compounding)
  was re-checked: the current path is year-marked and once-only, so no
  compounding is present (historical caveat not reproduced).
- Drift note (F4): the rating write is an inline copy of the rating policy
  rather than a call to `applyCreditRatingEvent`.
