# Stage 9 — Interaction with fields, herds, machines and staff

**Question.** Does certification touch fields/herds/sales through records rather than work orders, is there no hidden labour dependency, does enrollment leave inventory alone, and do all sale outlets see the same certification status?

**Stage verdict.** **Partially functional.** Enrollment is clean — no work order, no inventory mutation, no labour prerequisite. But one crop sale outlet (`settle_elevator`) never calls `resolveCertificationSale`, so the certified premium is outlet-dependent; and observation reports stored rather than derived status. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| No work-order dependency | `apply_certification.invoke` (`registry/certification.ts:47-158`) reads `state.fields` only to compute `totalAcres`; no `createWorkOrder`/scheduler call | source-verified | Effective ✓ |
| No hidden labour dependency | No labour state read in certification tools; `compile_audit_packet` is an explicit opt-in labor-domain tool (`labor.ts:1343`), not a prerequisite | source-verified | Reachable ✓ |
| Enrollment does not mutate inventory | enrollment returns state with changed `ledger`, `finance.cashCents`, `extendedSystems.certifications` only (`registry/certification.ts:133-142`) | source-verified | Effective ✓ |
| Three sale outlets consume certification | `markets-tool-sell-spot.ts:269`, `market-channels.ts:651`, `registry-livestock-sales.ts:532` | source-verified | Effective ✓ |
| `settle_elevator` ignores certification | `tools/registry/logistics.ts:936-1631` has no `resolveCertificationSale` call; lot path prices with `realized.realizedPriceCentsPerBu` (`:1041`) and standing (`:1044`) only | source-verified | Effective ✗ (CA-13) |
| No double-claim of premium | each sale applies premium once to its own price; `certificationPremiumPct` takes `Math.max`, not a sum (`:189-204`) | source-verified | Settled ✓ |
| Channel eligibility gate sees same status | `market-channels.ts:368-389` uses `activeCertifications` (derived status), so suspension blocks `local_csa` channel | source-verified | Effective ✓ |
| Observation uses stored status | `observe-views.ts:634-644` maps `application.status` raw; `profit-opportunities.ts:511-516` does the same | source-verified | Observable ✗ (CA-06) |

## Full trace

- **Public tool/action + exact schema.** `apply_certification` (`acres`, `certification`), `log_certification_record`, sale tools `sell_spot`, direct-market sale, `sell_product`, and the non-participating `settle_elevator` (generated schema with `lotId`, `quantityBu`, `priceCentsPerBu`, `dest`).
- **Registration / availability predicate.** `registry.ts:153,158`; sale registrations in markets/logistics groups; `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-495`).
- **Handler.** See stage 2/6 call sites; `settle_elevator.invoke` at `logistics.ts:936+`.
- **Engine mutation.** Enrollment state diff as above; sale outlets mutate `extendedSystems.certifications` only when audit fires; `settle_elevator` cannot suspend or pay a certification premium.
- **Scheduler / Night caller.** Certification enrollment is synchronous; no scheduler involvement. Night audit is independent of field/herd work.
- **Persisted state + invariants.** `application.acres` is the only field-derived value and is not tied to specific field ids; `assertCertifications:689-690` only requires positive finite acres.
- **Observation / alert.** credentials slice (`observe-views.ts:634-644`), `sell_certified_produce` opportunity (`profit-opportunities.ts:347-351,511-516`).
- **Ledger / NAV settlement.** Fee and premium settle through cash as in stages 5–6; `settle_elevator` posts its own ledger entries without certification.
- **Exact source symbols.** `apply_certification:41`, `resolveCertificationSale:514`, `activeCertifications:153`, `certificationPremiumPct:182`, `settle_elevator` registration `logistics.ts:936`, `buildObservation:1669`, `observe-views.ts:634`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-13` (outlet inconsistency), `CA-06` (stored vs derived status) in [findings-and-fixes.md](findings-and-fixes.md).
