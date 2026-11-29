# Stage 5 — Payment and stacking (`grazing_disaster`)

**Bottom line: PARTIAL (GD-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | Payment/pool returned by `claim_disaster_aid` (`disaster-aid.ts:263-264`) and `apply_grant` (`programs.ts:419-426`). |
| Reachable | PASS | Both read `state.programsState.funds['grazing_disaster'] ?? DISASTER_AID_POOLS_CENTS.grazing` (`disaster-aid.ts:137-140`; `programs.ts:317-319`) and persist the remainder. |
| Executed | PASS | `paymentCents = min(acres × 6,000, remaining pool)` (`engine/disaster-aid.ts:258-261`; `engine/programs.ts:432-443`). |
| Effective | PARTIAL | Cash posts once at Night through the receivable, but no shared recovery ledger caps grazing against feed aid or insurance (GD-04). |
| Observable | PARTIAL | Status tool reports a static pool (GD-03). |
| Settled | PASS | `grantReceiptsNight` once-only. |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** Grazing uses its own pool key and rate, distinct from feed; `kind`-specific document requirements are applied (`disaster-aid.ts tool:25-29,131-135`). Dedupe keys include `kind`, so feed and grazing are separate by construction — which is precisely why GD-04 needs an explicit cross-recovery cap.

Runtime **not re-probed**.
