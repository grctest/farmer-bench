# 12 — Profit and repeatability

**Stage verdict: Not viable as specified (source-derived).** The clean-audit credit is 5,000¢ and cannot be paid (FVI-01 + FVI-06). The rework costs are small relative to the opening 10,000,000¢ cash, but they are avoidable only by never triggering a failing check. A second check on new work-order data is reachable; a repeat/rework cycle for the same order cannot clear the credit. Technical support and economic viability are reported separately and neither is inferred from a reference seed or a single-seed run.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field`, `verify_ecosystem_credits`, `get_verification_status` | source-verified |
| Reachable | Partial | First check reachable; clean-audit credit gate unreachable | source-verified |
| Executed | Pass | Second check on a new work order reaches a new outcome key | source-verified (no runtime probe) |
| Effective | Partial | Outcomes/rework recorded; credit dead | source-verified |
| Observable and recoverable | Partial | `get_verification_status` shows outstanding gates; clearing writer absent (FVI-06) | source-verified |
| Settled and durable | Partial | Settlement path exists, never posts | source-verified |
| Repeatable and economical | Not viable | Economic reward = 0; repeated failing checks add avoidable cost; no fixed-seed run executed | source-verified |

## Effort/cost reconciliation (source-derived)

- **Opening coordinates (declared, not run):** seed `audit-fvi-2026-12-28`, ruleset `realism_v1`, opening `standard`, horizon 365 days (1,460 ticks). Opening cash is `STARTING_CASH_CENTS = 10,000,000` from `scenario.ts`.
- **Credit value:** `CLEAN_AUDIT_CREDIT_CENTS = 5000` (5,000¢; 50.00 currency units) — currently unreachable.
- **Rework / penalty costs per issue:** missing record up to `MAX_MISSING_RECORD_COST_CENTS = 5000` and up to 4 owner hours (`missingRecordCostCents`); feed audit 1,500¢ per failing attempt; calibration_check 5,000¢ per failing attempt; bin_probe cuts 5% of matching lot `valueCents` per failing attempt; spray_card −5 neighbour standing; stand_count follow-up order currently invalid.
- **Effort to keep all gates clean:** `auditReady` requires at least one verification outcome, all PASS, `operationsLogCoverage === 100`, no open issue/missing record, and all 31 lifecycle-chain duties complete. The last requirement cannot be met from any public path (FVI-01); `chainAuditReport` has 31 duties with no evidence path for most. Even the `soil-test` duty has no work-order/operations-log mapping.
- **Second cycle.** A second check on a *new* work order is reachable and records independently. A re-verification of the *same* work order after rework cannot clear the credit because `reworkComplete` has no writer (FVI-06) and the chain gate is permanent (FVI-01).
- **No economic claim from references.** The committed reference-year/lens artifacts do not exercise the inspector; they cannot establish inspector profitability. No runtime economic probe was run.
- **Technical vs economic.** Technical support is partial: tools exist, most checks execute and persist; the economic service is not viable because the reward cannot pay and the clearing path is absent.
- **Findings.** FVI-01, FVI-02, FVI-06, FVI-08, FVI-11.
- **Runtime status.** Not re-probed.
