# Gate 7 — Recoverable at real cost

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Recovery | Reach | Bounded / once-only | Evidence |
|---|---|---|---|
| Replant a thin stand | `REPLANT_TRIGGERS.sugar_beet` deadline 125 | Trigger only below 23,000 plants/ac | `timing-curves.ts:575` |
| Re-schedule defoliation | No work-order kind in schema; priced scope-reject variant | n/a | `crop-completion-harvest.ts:1143` |
| Careful re-lift | Re-lift uses lifter scope; breakage only when unscoped | Priced at lift | `crop-completion-harvest.ts:1146` |
| Clamp protection | `protect_clamp` → `protectClampPaid` | 1,200 ¢ once; `PRECONDITION_FAILED` if already protected; no free value restore | `storage.ts:150`, `:173` |
| Sort / feed diversion | Feed outlet via inventory consumption | Once per lot | `engine/market-sale-paths.ts` |
| Next-season plow | Obligation marker | Charged once | `field-history.ts:791` |

Protection raises storability by +0.1 capped at 0.95 and sets condition
`protected`; it does not restore already-lost sugar/tare. **Verdict: pass (source-verified), except the enabling-tool drift noted in Gate 6.**
