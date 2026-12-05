# Verification — conservation lease (78)

Method: source-first; **not re-probed** (no tests/lint/typecheck/`lat check`/scripts/providers/shell; no dispatcher probe authorized). Runtime success never claimed.

| Claim | Class | Evidence |
|---|---|---|
| 4 tools, one entry each; M/A/E actions, `*` status; operations domain | source-verified | `tools/registry/land-enterprises.ts:19-140` |
| Payment immediate at enrollment, state-derived 6500/2500c/acre, once-key `land-payment:{id}` | source-verified | `land-enterprises.ts:63-82,205-246` |
| `paymentDueDay` stored/published, never used to schedule | source-verified | grep `paymentDueDay` in land-enterprises.ts: only profile/band/enrollment writes |
| Full easement stops planting; hunting does not restrict | source-verified | `registry-work-order-planting.ts:514-524`; `land-enterprises.ts:247-263` |
| Partial easement `enterpriseUse` **not** set (old F2 resolution absent) | source-verified | `land-enterprises.ts:250-262` (committed = croppable≤0) |
| Zone-fanout cropping gate has no tools caller | source-verified (grep) | `croppingAcresField` in `tools/` → no files found |
| Duty gates: exact code, one-time ack, on-due-day OK, after → `DUTY_OVERDUE` | source-verified | `land-enterprises.ts:409-471` |
| Night breach caller live (events system, night phase) | source-verified (grep) | `events.ts:1227-1228` in `createEventSystem` run wrapper |
| Breach clawback cash-capped; negative-cash anomaly | source-verified arithmetic | `land-enterprises.ts:492-512,549` |
| Terminate: 20% clawback, `INSUFFICIENT_FUNDS` no-mutation, field freed | source-verified | `land-enterprises.ts:341-406` |
| Expiry sweep frees fields; re-enrollment next year possible in source | source-verified | `land-enterprises.ts:302-338,178` |
| NAV: bucket excluded from `assembleNav.total`; cash counted once (adding bucket would double-count) | source-verified arithmetic | `scoring.ts:621,665,703,705-727,753`; enrollment cash posting `land-enterprises.ts:229-246` |
| Status returns full enrollments/bands/previews (not counts-only) | source-verified | `landEnterpriseStatusView:652-679`; `get_land_enterprise_status:133-137` |
| Tenure/standing-crop eligibility never checked in enroll | source-verified (absence) | `enrollLandEnterprise:176-204` — no tenure/cropStand read |
| Sequence split authority (ids + funds counter) | source-verified | `land-enterprises.ts:15-28,274-280`; invariant `invariants-extra.ts:1715-1744` |
| Whole-field yield on enrolled acres magnitude (double-dip size) | **not re-probed** | planting-gate pass is source-verified; harvest-yield path not executed |
| Fixed-seed 365d persona profitability | **not re-probed** | no probe authorized; stage 06/07 are band arithmetic only |
| Prompt-note old F2 "unconditional enterpriseUse" | historical — **contradicted by current source** | see row above (`:250-262`) |

Lat: `lat_locate` no matches for named sections; direct reads used (README). Named map files absent under `lat.md/` (glob) — drift noted.
