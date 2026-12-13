# Weed-program farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** The multi-pass weed loop is implemented in source: the Night agronomy system advances the seedbank and decays herbicide carryover from persisted field state, spray completion applies efficacy-adjusted seedbank reduction and resistance accrual, mechanical passes consume attachments and mutate the seedbank with stage/crop eligibility, tillage policy feeds residue, compaction and fuel, and the Night charge path prices completed weed passes with structured order tags. The known M-41-1 memo-matching issue does not reproduce at current source (the dedupe reads structured `orderIds` tags). Remaining defects are helper/model drift: an exported memo-marker helper with no caller, and an advisory seedbank projection whose control model disagrees with the live completion math.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed, so rotated chemistry vs mechanical control vs treadmill chemistry is unmeasured.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Seedbank, carryover, resistance, scouting reads |
| [02-seedbank-and-carryover.md](02-seedbank-and-carryover.md) | Night seedbank/carryover dynamics |
| [03-mode-rotation.md](03-mode-rotation.md) | Spray passes and resistance |
| [04-mechanical-control.md](04-mechanical-control.md) | Weeder/hoe passes and charges |
| [05-tillage-and-rotation.md](05-tillage-and-rotation.md) | Tillage policy and rotation history |
| [06-label-gates.md](06-label-gates.md) | Label, rate, REI and activation gates |
| [07-profit.md](07-profit.md) | Costs, yield, grade, cash, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Prior-audit status

- L-41-3 (seedbank projection unwired) is resolved per the brief; `projectWeedSeedbank` is called by `weedManagementAlerts` (`observe-alerts.ts:2288`) and labelled `settlementInput: false`.
- **M-41-1 does not reproduce at current source.** `weedCompletionCharges` skips an order only when `ledgerRecordsWeedOrder` finds the structured `weed-pass-order:<id>` tag in a posting's `orderIds` (`agronomy.ts:741-749`, `:786-788`), not when a memo contains the order id. No memo-based weed-order dedupe remains.
