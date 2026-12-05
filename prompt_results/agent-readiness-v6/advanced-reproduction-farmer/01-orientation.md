# 1 — Orientation (prompt 70)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

| Gate | Evidence |
|---|---|
| Exposed | `get_advanced_reproduction_status` registered once, phase `*`, readOnly (`tools/registry/advanced-reproduction.ts:88-112`); visible even without livestock domain (not in `LIVESTOCK_ONLY_TOOLS`, `tools/registry.ts:732`). |
| Reachable | No `available`/`prerequisite` gate; always reachable — including on farms with no livestock, where it returns empty herds. |
| Executed | Inline read handler; no mutation. |
| Effective | Returns only herds where `advancedReproduction !== undefined` plus `pending = advancedReproductionAlerts(state).length`. Breedable, open, protocol-free herds — the exact population the persona must act on — are **invisible**; no protocol catalogue, cost, days-to-AI, donor/recipient guidance, or "next action" is published. |
| Observable | `get_herd_status` publishes `breeding{status,daysBred,species}`, `scc`, `milkFatPct`, `tankTempC`, replacement and standstill (`tools/registry/foundation.ts:521-535`), but **not** pending protocol AI dates; observation alerts (`engine/advanced-reproduction.ts#advancedReproductionAlerts` l.451, spread at `engine/observe-views.ts` l.3396) name the herd and due/overdue state. Agent must combine three reads. |
| Recoverable | Status `pending` counts incomplete protocols only; a failed/completed protocol leaves no alert and no "rebook eligible" hint. |

Trace: `TOOL_REGISTRY` (`tools/registry.ts` l.209 spread) →
`providerVisibleTools` (l.771, non-placeholder) → handler above →
`advancedReproductionAlerts` over `herd.advancedReproduction.protocols[]`
(state shape `engine/state/herd-state.ts#SyncProtocolRecord` l.48).
