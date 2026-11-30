# Stage 5 — Payment and cap (`feed_disaster`)

**Bottom line: PARTIAL (FD-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | Payment amount and pool remaining returned by `claim_disaster_aid` (`disaster-aid.ts:263-264`) and `apply_grant` (`programs.ts:419-426`). |
| Reachable | PASS | Both paths read the pool from `state.programsState.funds['feed_disaster'] ?? DISASTER_AID_POOLS_CENTS.feed` (`disaster-aid.ts:137-140`; `programs.ts:317-319`) and write `poolRemainingAfterCents`/`poolRemainingCents` back (`:231-234`; `:409-414`). |
| Executed | PASS | `evaluateDisasterAid` caps `requested = acres × 12,000` at the remaining pool (`:258-261`); `evaluateExtendedProgram` caps at `min(requested, poolRemainingCents)` (`engine/programs.ts:432-443`). |
| Effective | PASS | A payment is `other_income`/`gov_payments` via the receivable and Night `grant_payment` settlement; the pool cannot be replenished by a caller argument. |
| Observable | PARTIAL | `get_disaster_aid_status` returns the static catalog pool rather than the persisted fund balance (FD-03), so an agent cannot see remaining capacity after a claim. |
| Settled | PASS | `grantReceiptsNight` once-only. |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** Fee/rate constants are shared by both paths; no caller-supplied rate key is read by either handler. `RATES_PENDING` responses from `apply_grant` pay 0 and still stamp the program id and remaining pool (`programs.ts:355-377`).

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **payment cap**, the current source is partially functional: `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/events.ts#activeHazardCount`, `engine/credit.ts#emergencyMicroDistressReason`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The open item on this stage is FD-01 (`apply_grant` is a second, ungated feed-aid authority) FD-02/FD-03 (Self-attested loss and misreported status readout). No runtime provider or full test suite was run.
