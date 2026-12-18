# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional.** The camera settles cleanly and the state
invariants accept every camera transition by source reading, but the economic
reconciliation is decisively negative and the one positive line (the 0.1 h/day
capacity credit) is not tied to a working asset.

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | No profitability tool for an asset; the agent reads `get_automation_status`, `get_power_status`, `get_security_status` and the NAV breakdown. | source-verified |
| Registration / availability predicate | All unconditional; the economics come from the profile and settlement, not from a gate. | source-verified |
| Handler | Buy/service/sell handlers return engine-derived costs and proceeds; no caller price. | source-verified |
| Engine mutation | Capital posting, annual maintenance posting, repair posting, wear, theft multiplier. | source-verified |
| Scheduler / Night caller | `chargeAutomationAnnualMaintenance` (day 1), the rule/asset wear pass, `advancePowerNight`, `theftNight`. | source-verified |
| Persisted state / invariants | `assertStateInvariants` after every tick: cap, kind, condition bounds, power bounds, rule bounds. No camera-specific field can violate them by construction. | source-verified (not runtime-probed) |
| Observation | Condition, service due, load, theft factors, labour summary. | source-verified |
| Ledger / NAV settlement | All four cash postings and the condition-scaled NAV bucket. | source-verified |
| Exact source symbol | `AUTOMATION_ASSET_PROFILES.security_camera`, `CAMERA_LOSS_SHARE`, `theftNight`, `automationRepairCostCents`, `automationLabourHoursForState`, `assertStateInvariants` | source-verified |
| Evidence class | All rows source-verified; no runtime probe. | source-verified |

## 365-day reconciliation (one camera, bought day 1)

Published constants used: capital 400,000¢; annual maintenance 30,000¢; power
0.5 kW; hours saved 0.1 h/day; direct labour rate 1,800¢/h; camera loss share
0.25; theft severity losses 25,000/10,000/2,500¢.

### Cash side

| Line | Bound to the `security` rule | Unbound |
|---|---|---|
| Capital (equipment debit / cash credit) | −400,000 | −400,000 |
| Annual maintenance (day-1 Night) | −30,000 | −30,000 |
| Wear: 1 point per executed Night → 0 at nights 100/200/300; 3 repairs at 30,000 | −90,000 | 0 (never executes) |
| End-of-year condition | 35% | 100% |
| Optional restore to 100% for resale | −19,500 | 0 |
| **Operating cash out (excl. capital)** | **−120,000** (−139,500 restored) | **−30,000** |

### Benefit side

| Line | Value | Basis |
|---|---|---|
| Theft deterrence | ≤ 1,875¢/yr | One theft event per year (SC-07); low severity 2,500¢ × (1 − 0.25) = 1,875¢ saved. Even a high-severity event saves only 18,750¢. |
| Labour capacity | 65,700¢/yr equivalent | 0.1 h/day × 1,800¢/h × 365, realised as overhead-reserve reduction, not cash. Credited even when the camera is worn (SC-03). |
| Power | 0 | 0.5 kW load; no revenue. During an outage it needs backup capacity. |

### Net

- Bound, operating cash + deterrence: −120,000 + 1,875 = −118,125¢/yr (the
  400,000¢ capital is separate and recoverable by resale at the terminal
  condition).
- Bound, cash + capacity value: −118,125 + 65,700 = −52,425¢/yr (before the
  optional restore).
- Unbound, operating cash + deterrence: −30,000 + 1,875 = −28,125¢/yr.
- Unbound, cash + capacity value: −28,125 + 65,700 = +37,575¢/yr, but that
  positive only exists because the capacity credit is paid without a working
  camera.

Break-even: the theft base would have to be ≈ 40,000¢/yr just to cover the
annual maintenance at the 0.25 share, and far larger to repay 400,000¢ capital.
The model's actual maximum deterrence is 1,875¢/yr. The camera is therefore a
capital store (recoverable by resale at full condition), not a profitable
investment.

## Invariants

- Every camera field the invariant hub reads stays in bounds:
  `conditionPct` 0..100, known kind, list length ≤ 20, power fields non-negative
  and the outage ≤ 30. No camera action writes an unbounded value.
  (source-verified; not runtime-probed)
- No year-boundary writer clears the asset or the rule, so the second season
  sees the persisted condition, the maintenance stamp and the binding.

## Repeatability

- Second season: condition 35 (bound) or 100 (unbound), rule still bound,
  `lastMaintenanceYearIndex` from the prior year, so day-1 Night charges
  30,000¢ again. A second camera is refused unless it carries a distinct
  `linkedId` (SC-05).
- Harness-fault risk on the camera path is low by source: all reads are total,
  the service-summary reduce is guarded, and notice ids are unique per
  day/asset. A full 365-day run reaching terminal state is **not
  runtime-probed**.

## Stage checks

| Check | Result |
|---|---|
| Capital, maintenance, power and labour reconciled against the real effect | PASS (above) |
| Second season shows persisted condition and binding | PASS by source |
| `assertStateInvariants` holds | PASS by source reasoning; not runtime-probed |
| Economically viable | FAIL (SC-08) |

## Findings

- **SC-08 (Medium):** economically non-viable as a profit asset.
- **SC-03 (High):** the labour credit is not gated on the asset working.
- **SC-01 (High):** binding the rule makes the wear worse without improving
  deterrence.
