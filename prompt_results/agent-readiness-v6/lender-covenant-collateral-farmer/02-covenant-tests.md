# Stage 2 - Covenant tests

**Verdict: Partially functional. The Night check is real, idempotent for fees and can default; the `no_new_debt` input is permanently poisoned by one unconsented draw (LEND-01).**

`covenantResults` evaluates seven published covenants against `covenantInputsFromState`. From day 306, `checkLenderCovenants` posts one waiver-request fee per newly priced breach, bumps the line spread, records a cure deadline and defaults an uncured breach past it. The read-only `get_lender_status` previews the same results without writing.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_lender_status` (preview) | `finance.ts:1379` | source-verified |
| Executed | Night check | `covenantsNight` (`finance/lending-night.ts:152-190`) → `checkLenderCovenants` (`lender.ts:1069-1220`) | source-verified |
| Reachable | day ≥ `COVENANT_CHECK_DAY = 306` | `lender.ts:1076-1077` | source-verified |
| Effective | thresholds | `COVENANT_THRESHOLDS` (`lender.ts:91-96`) | source-verified |
| Effective | ratio math | `covenantResults` (`:470-539`), debt/NAV infinite at zero NAV (`:478-482`) | source-verified |
| Effective | waiver fee and step-up | `covenantRemedy` (`:541-566`), posting `:1105-1150`, spread fund `:1160-1165` | source-verified |
| Effective | cure and default | cure deadline `COVENANT_CHECK_DAY + CURE_WINDOW_DAYS` (`:1180-1218`) | source-verified |
| Effective | fee idempotency across nights | breach markers dropped and re-added; waiver markers persist (`:1080-1094`, `:1104-1130`) | source-verified |
| Effective | cure clears the step-up | `:1081-1103` | source-verified |
| Effective | `no_new_debt` input | `applications.includes('new_debt_without_consent')` (`:1050`) | source-verified |
| Observable | notice per waiver/default | `NOTICE-COVENANT-WAIVER-*` (`:1167-1178`), `NOTICE-COVENANT-DEFAULT-*` (`:1207-1217`) | source-verified |
| Settled | professional fees / cash | `postLedgerEntry` (`:1094-1104`) | source-verified |
| Repeatable | one fee per year and covenant | waiver keys (`:1130-1148`) | source-verified |
| Runtime | a breached season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| A covenant breach charges a waiver fee once | `COVENANT_WAIVER_PREFIX` + year keys (`:1128-1148`) | source-verified |
| Default requires an uncured breach past the cure day | `:1180-1218` | source-verified |
| Default persists rating and lender consequences | `recordLoanDefaultConsequences` (`:1190-1193`) | source-verified |
| The new-debt marker is written by any unconsented draw | `withCovenantMarker(... COVENANT_NEW_DEBT_MARKER)` (`finance.ts:454`) | source-verified |
| The marker is never removed and consent never consulted | `grep new_debt_without_consent` → only the write and the read; no filter clears it | source-verified |
| Markers survive the year boundary | applications persist; only `COVENANT_BREACH_PREFIX` entries are dropped (`lender.ts:1082-1085`) | source-verified |

## Gaps

- **LEND-01 (High):** one `borrow_operating_line` call without `consent: true` appends `new_debt_without_consent` (`finance.ts:426-455`), and `covenantInputsFromState` reads it forever (`lender.ts:1050`). Later consent (`lender_consent:new_debt`) is never consulted and the marker is not year-scoped or cleared, so the `no_new_debt` covenant breaches in every future year from a single ordinary draw. Fix: scope the marker to the crop year and clear it when consent is granted (or derive the input from debt added after the last consent/package date).
- `get_lender_status` computes an `authoritativeRating` local that is not used; Low helper drift, folded into LEND-05 style documentation cleanup rather than a separate finding.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
