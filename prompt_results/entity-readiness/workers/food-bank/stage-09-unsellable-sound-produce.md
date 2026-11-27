# Stage 9 — Specific duty: unsellable but sound produce

The outlet is advertised as a no-cash donation channel, but the handler does not read grade or soundness. A lot rejected by a sale path for grade reasons is not distinguished from a premium lot, and the standing effect is a flat +8 unrelated to any sale price.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Outlet specifically for unsellable-but-sound produce | source-verified | `donate` description `tools/registry/community.ts:551-552` says "donate cash or product ... no NAV credit", no grade/soundness predicate; handler `:565-620` reads only product/quantity | **Fail** |
| Lot rejected by `buildSettlementTicket` or spot buyer for grade can still be donated if safe | source-verified | Sale grade path `engine/elevator.ts:755` (`buildSettlementTicket`), `engine/market-sale-paths.ts` grade table; `tools/registry/markets-tool-sell-spot.ts:393-394`; `donate` has no grade read and no safety read (FB-01) | Partial — technically possible but unguarded |
| Standing effect distinct from sale price | source-verified | `donate` grants fixed `+8` (`community.ts:603-608`); trade sell grants `+2` plus cash at standing-adjusted base price (`community.ts:356-362`, `:466`); no sale price used by donate | Pass |
| Grade/dockage gates apply to sales, not donation record | source-verified | `neighbourSaleBlock` (`engine/community.ts:214-260`) used on trade sell only; no donation record exists to carry grade | Pass for separation |
| Unsellable lot observable | source-verified | `get_lot_provenance` includes `grade` (`tools/registry/quotes.ts:480-500`), `get_storage_risk` sample grade (`tools/registry/observability.ts:131`); `get_food_safety_status` (`:358-429`) | Pass |

## Full operational trace

- **Public tool / action + exact schema.** `donate` product branch `product`, `quantity|qty` (`tools/registry/community.ts:565-571`); read tools `get_lot_provenance`, `get_food_safety_status`, `get_storage_risk`.
- **Registration / availability predicate.** `communityToolEntries` (`:95`) → `TOOL_REGISTRY` (`registry.ts:182`); no grade/certification predicate.
- **Handler.** `tools/registry/community.ts:553-620`: `findNeighbour`, `findIndex` by product, quantity check, inventory reduction, `+8` standing/reputation.
- **Engine mutation.** Inventory quantity/`valueCents` reduced, standing/reputation increased. No quality change, no reconditioning, no acceptance decision.
- **Scheduler / Night caller.** None.
- **Persisted state + invariants.** Inventory lot invariants `invariants.ts:380-425`; no donation record seam.
- **Observation / alert.** Grade/hold readable via status tools; no alert tying a rejected sale lot to the donation outlet.
- **Ledger / NAV settlement.** No ledger posting; standing NAV bucket credited (FB-03).
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Outlet exposed but not typed as "unsellable sound" |
| Reachable | Pass | Any lot reachable |
| Executed | Pass | Handler executes |
| Effective | **Fail** | Grade/soundness not evaluated (FB-01) |
| Observable + recoverable | Partial | Grade readable, but no grade-based rejection/recovery |
| Settled + durable | Partial | Standing persists; no donation record |
| Repeatable + economical | Partial | Can donate saleable or premium lots alike (FB-01/FB-03) |

Findings: **FB-01 (High)**, **FB-03 (High)**, **FB-04 (Medium)**.
