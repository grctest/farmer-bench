# Stage 9 — Observation and auditability of the margin

**Stage verdict:** Partially functional. The margin, cost stack, cull share and demand headroom are published into `buildObservation`, but the cost stack omits required lines (FBE-04), provenance is not surfaced (FBE-09), and the published demand tool schema hides its arguments (FBE-05).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** `get_flower_enterprise_budget` (read-only, phase `*`, `crop_id`/`year_index` in `docs/reference/tools/markets-17.json`, committed-artifact); `buildObservation` output `flowerEnterprise` view.
- **Registration/availability:** one registry entry, no placeholder; observation runs as the final tick slot.
- **Handler:** `observe-views.ts:5342` computes `flowerEnterpriseView = flowerEnterpriseObservation(state)`; `observe.ts:4358-4366` includes it only if some crop has revenue, cost, cuts or bunches on hand. `flowerEnterpriseBudget` supplies per-crop `revenueCents`, `labourCents`, `coolerCents`, `packingCents`, `cullLossCents`, `costCents`, `marginCents`, `cullSharePct`, `demandCapBunches`, `settledBunches`, `headroomBunches`, `cutCount`, `bunchesOnHand`, `cullBunches`, and `costStack` with `ledgerPostingIds`/`labourPostingKeys`.
- **Engine mutation:** none.
- **Scheduler/Night:** observation reflects post-settlement state each tick; Night notices (expiry/settlement) are in the Inbox.
- **Persisted state/invariants:** observations are derived views, not persisted; invariants guarantee the underlying seams are well-formed.
- **Observation/alert:** enabling tools `['manage_storage action=hold_flowers', 'sell_direct']`; `CAPACITY_EXCEEDED` hints `hold_flowers`; grade ladder haircuts published.
- **Ledger/NAV settlement:** margin is ledger-derived for revenue and the four cost lines but not year-scoped (FBE-02) and not full-cost (FBE-04); NAV is separate from margin.
- **Exact source symbols:** `engine/observe.ts#buildObservation:4013-4377`, `engine/observe-views.ts:5342`, `engine/flower-enterprise.ts#flowerEnterpriseObservation/#flowerEnterpriseBudget`, `tools/registry/diversification.ts#get_flower_enterprise_budget`, `docs/reference/tools/markets-17.json`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Margin/costs/headroom published in observation | `observe.ts:4358-4366`, `flowerEnterpriseObservation` | source-verified |
| Per-line posting ids/provenance published | `FlowerCostProvenance`, `flowerEnterpriseBudget:871-896` | source-verified |
| Grade ladder haircuts published | `flowerEnterpriseObservation.gradeLadder` | source-verified |
| Cost stack lacks seed/fertility/hire | `FlowerCostProvenance.line` | source-verified (FBE-04) |
| Provenance gaps not published | no `provenanceGaps` call in observation path | source-verified (FBE-09) |
| Public schema omits settlement args | `markets-18.json` | committed-artifact (FBE-05) |

**Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ⚠ (FBE-04/FBE-09/FBE-05) · Settled ⚠ (FBE-02) · Repeatable ✓.
