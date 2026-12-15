# Prompt: feed-mill receiving destination (logistics entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `feed_mill` receiving destination**. The question is whether each buyer has a distinct receiving band and a second truck can route to a receiver that is not full, instead of idling in a queue because the matrix treats all buyers as one sink.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/marketing-channels.md#Elevator and freight` — receiving capacity, ranking and haul booking.
- `lat.md/catalog-domains.md#Operations catalogs` — receiving catalog authority.
- `lat.md/events-markets.md#Supply shocks and competitors` — competitor occupancy of shared slots.
- `lat.md/finance.md#Ledger` — freight and settlement posting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — `get_elevator_matrix` discloses every destination's free capacity with complete schemas.
- **Reachable** — a haulable lot and a delivery slot make the feed-mill destination available.
- **Executed** — a booking or spot delivery consumes capacity at the canonical destination key once.
- **Effective** — `receivingCapacityBu` and `remainingReceivingBu` derive free space from catalog and state, never a caller label.
- **Observable and recoverable** — ranking, distance and free capacity are disclosed; a full receiver is skipped rather than silently rejected.
- **Settled and durable** — freight and proceeds post once and survive the tick and year boundary and NAV.
- **Repeatable and economical** — a second truck routes to a non-full receiver and a stale booking cannot reserve capacity twice.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the `feed_mill` receiving row loads with its own band from the receiving catalog; a caller-supplied capacity is rejected.
2. **Canonical destination** — `canonicalDeliveryDest` binds each ranked buyer to one receiving key so bookings cannot be split across aliases.
3. **Free capacity** — `remainingReceivingBu` reports the same free space the handler enforces at delivery.
4. **Ranking** — `rankHaulDestinations` prefers an open receiver by distance and net revenue, so a second truck is not stranded.
5. **Settlement** — delivery consumes capacity once, posts freight and proceeds once, and NAV counts the lot once.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu`, `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`, `src/farmbench/tools/registry/logistics.ts#canonicalDeliveryDest` — that the destination is real and state-bound.
- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/scoring.ts#computeNav` — that routing, ticket and NAV agree.

## 5. Scope guardrails

Keep scope focused on this receiving destination and the haul path that serves it. Do not audit unrelated buyers except where ranking directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a booking helper is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/logistics/feed-mill-receiver/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/market-system.ts#futuresSettlementEntries` and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` are current settlement-path authorities near the receiving seam.
- Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/runner/dispatcher.ts`.
- Verified present: `feed_mill` is a distinct receiving key with its own band and distance; canonical destination mapping, free-capacity reads, `SLOT_FULL` booking gate, ranking and settlement ticket are live.
- No finding was listed as resolved for this audit; L-01 reproduced.
- Remaining caveat: L-02 `remainingReceivingBu` omits rival occupancy, so `rankHaulDestinations` can prefer a receiver the booking gate then rejects with `SLOT_FULL`; FM-01 `feed_mill` has no market channel row, so `get_elevator_matrix` cannot rank it even though `schedule_delivery dest=feed_mill` accepts it.
- Further caveat: L-01 the 6,000 bu/day `feed_mill` band is a low-confidence provisional estimate; catalog-derived, not caller-overridable.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
