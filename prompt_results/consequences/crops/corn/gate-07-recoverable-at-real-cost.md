# Gate 7 — Recoverable at real cost (`corn`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` with `replant: true`; `dry_grain`/aeration; disposal |
| Registration / availability | Failed stand or `replantRecommended` required (`registry-work-order-planting.ts:761-771`) |
| Handler | Replant branch of `applyPlantCompletion` (`crop-completion.ts:770-773`) |
| Engine mutation | New stand replaces failed stand; new seed expense posted |
| Scheduler/Night caller | Normal crop tick |
| Persisted state / invariants | Residual compaction and seedbank retained (`crop-completion.ts:1205-1238`) |
| Observation / alert | `REPLANT_REQUIRED` carries `replantEconomics` (`registry-work-order-planting.ts:779-795`) |
| Recovery action | Replant, dry, aerate, isolate, dispose |
| Buyer / disposal gate | Refused lots route to disposal via `settledLotPriceCents` |
| Ledger / NAV settlement | Seed cost posted once per order (`registry-work-order-planting.ts:1044-1058`) |
| Source symbol | `timing-curves.ts#replantEconomics`; `drying.ts#binEntryAllowed` |
| Evidence class | source-verified |

## Assessment

Paid recovery exists and residual damage is retained. `replantEconomics` is advisory guidance only;
the actual charge is the new seed order. No free full-value restoration was found.
