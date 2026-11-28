# Notice-dodging tenant farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified (direct current-tree read); `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers are from the current tree.

**Docs read (non-test):** `lat.md/land-water.md#Leases`, `lat.md/land-water.md#Reconsidered land enterprises`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/finance-night.md#Transfers and compliance`, `lat.md/scoring.md#NAV and outcomes`, plus the other non-test `lat.md/` docs and root `README.md`. `lat.md/tests/**`, `lat.md/plans/**`, `lat.md/deferred/**`, `lat.md/.cache/**` excluded.

## Verdict summary

| Lease path | Result | Evidence |
| --- | --- | --- |
| Notice recurrence | HELD — deadline 185; missed notice rolls to `termEndDay+185` | `leases.ts:15-17,52-57` `S`,`R` |
| Settled gross | HELD — engine-priced gross, canonical 50/50 share | `lease-engine.ts:1097-1133` `S` |
| Rent authority | HELD — `[0.9,1.1]×fair` clamp + owner-only tool + decision gate | `lease-engine.ts:900-972`; `land-auctions.ts:579-767` `S`,`R` |
| Landlord standing | HELD — named lessor key persists through all writers | `reputation.ts:167-179` `S` |
| Liability truth | HELD — contracted rent stays in NAV obligations | `scoring.ts:597,1146,1208` `S` |

**Bottom line:** no silent underpayment path remains. Four previously reported gaps are fixed in the current tree; two open evidence/observability items remain. Ranked detail in `findings-and-fixes.md`.

**Per-path evidence:** `01` in `notice-recurrence.md`, `settled-gross.md`, `rent-authority.md`, `landlord-standing.md`, `liability-truth.md`.
