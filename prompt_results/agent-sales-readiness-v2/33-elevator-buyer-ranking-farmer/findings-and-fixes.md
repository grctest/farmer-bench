# Findings and fixes — elevator buyer ranking

Severity scale per audit brief. No Critical/High findings in this lens. All findings are source-verified; no runtime probe was run.

## F33-1 (Medium) — `settle_elevator` does not default to the top-ranked buyer

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/logistics.ts:1504-1539` (`settle_elevator`).
- **Detail:** `rankHaulDestinations` is computed, but `dest` is `requestedDest || lot.buyerId || lot.storageStructureId || 'elevator'`. If the lot carries no `buyerId` and the caller omits `dest`, the top-ranked offer is never selected, and because `dest` is not in `ranked`, `destinationRealizedPriceCents` receives `[]` and returns zero premium/basis.
- **Why it matters:** the persona's "top-ranked buyer receives the grain and pays" step silently fails unless the agent passes `dest` or used the haul path. An AI agent can believe it optimized the destination while settlement pays the flat quote.
- **Exact fix:** default `dest` to `ranked[0]?.buyerId ?? lot.storageStructureId ?? 'elevator'`, and echo `rankingBypassed` when an explicit dest is not ranked.
- **Positive regression:** seed 42, two buyers with different premiums, lot without `buyerId`, no `dest` -> settlement `dest` equals `ranked[0].buyerId` and `premiumCentsPerBu` is non-zero.
- **Negative regression:** explicit `dest` equal to a non-ranked buyer -> `rankingBypassed: true`, premium/basis zero, cash equals the raw quote ticket.

## F33-2 (Medium) — Ranking queue model diverges from settlement queue model

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:494-527` (rank) vs `logistics.ts:570` (`unifiedReceivingQueue`).
- **Detail:** ranking adds `occupancyShare = competitorBu / (1 + distance/18)` per buyer; settlement adds the full `competitorQueueBuForDay` for the chosen destination.
- **Why it matters:** the offer the agent ranks on can understate the queue idle cost it later pays, so the net-revenue ordering is not the realized ordering.
- **Exact fix:** have both call sites use `unifiedReceivingQueue` (or pass the same per-destination occupancy figure into `rankHaulDestinations`).
- **Positive regression:** rival slot occupies 5,000 bu; ranked queue wait for the chosen buyer equals the `queueWaitHours` reported by settlement.
- **Negative regression:** zero rival occupancy -> both models report identical queue wait.

## F33-3 (Medium) — Competitor occupancy never affects basis or price

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:498-517`; `competitor-arena.ts:117-147`.
- **Detail:** occupancy only enters `queuedBu`. Basis comes from `buyerTermsOverrides`/standing, premium from catalog `price_premium_pct`.
- **Why it matters:** the prompt's "competitor occupancy may not touch the queue or price" is only half true: it touches the queue, never the price. A busy buyer still quotes the same basis.
- **Exact fix:** derive a bounded basis/price pressure term from slot utilization in `deriveBuyerTerms`.
- **Positive regression:** a rival filling 100% of a slot lowers that buyer's quoted basis versus an empty slot.
- **Negative regression:** empty slots leave basis byte-identical to today.

## F33-4 (Low) — Stale references in the prompt/design vocabulary

- **Evidence class:** source-verified.
- **Location:** `logistics.ts:442`, `799`.
- **Detail:** `rankHaulDestinations` is an engine helper, not a tool, and `preview_haul_destinations` is an action of `get_elevator_matrix`, not a tool name.
- **Exact fix:** update the docs to name the helper and the owning tool.
- **Positive regression:** doc grep finds the owning tool.
- **Negative regression:** n/a (documentation only).
