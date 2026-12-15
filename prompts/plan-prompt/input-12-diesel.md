# Prompt: diesel (input product entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `diesel` fuel product**. The question is whether bulk tiers, delivery cost and per-operation burn reconcile with a bounded tank reserve, rather than a price tag that can create free litres or bypass the cap.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md#Fuel and logistics` — bulk tiers, reserves and delivery.
- `lat.md/catalog-domains.md#Products, markets, and finance` — fuel catalog authority.
- `lat.md/events-markets.md#Supply shocks and competitors` — rationing and price shocks.
- `lat.md/finance.md#Ledger` — fuel expense posting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one catalog row and one refuel or delivery tool path with complete schemas.
- **Reachable** — cash, tank capacity and the documented delivery window make fuel available.
- **Executed** — a delivery posts one cash expense and adds litres once under a unique id.
- **Effective** — `fuelBulkDiscountRate` and `fuelDeliveryCostCents` derive the price from delivered volume, and `refuelTank` debits litres per operation.
- **Observable and recoverable** — tank level, reserve and next enabling tool are disclosed; a top-up above capacity rejects specifically.
- **Settled and durable** — fuel expense and consumption survive the tick and year boundary and reconcile with NAV.
- **Repeatable and economical** — a second delivery cannot double-credit litres or keep a stale bulk tier after a shock expires.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the `diesel` row loads with its published price and tier bands from catalog authority; a caller price is rejected.
2. **Delivery pricing** — `fuelBulkDiscountRate` and `fuelDeliveryCostCents` apply only to delivered volume and cannot reduce the price below the published floor.
3. **Tank bound** — `refuelTank` respects tank capacity and the 5 L reserve; an overfill fails cleanly without minting litres.
4. **Burn authority** — field operations debit litres from the persisted tank through the documented per-hour rate, never from a caller quantity.
5. **Shock behaviour** — a rationing or price shock expires on its end date and cannot keep taxing later quotes.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → operation burn → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`, `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` — that pricing is catalog- and volume-bound.
- `src/farmbench/engine/machinery.ts#refuelTank`, `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct`, `src/farmbench/engine/scoring.ts#computeNav` — that litres, shocks and NAV agree on one state.

## 5. Scope guardrails

Keep scope focused on this one product and the machines that consume it. Do not audit unrelated fuel products except where tier or shock logic directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a pricing leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/input/diesel/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` and `#COLD_START_UPSET_PCT` are current cold-weather machinery/burn authorities.
- Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/registry/machinery.ts`.
- Resolved in audit: catalog price authority, volume-only tiers, one-time delivery posting with a unique lot and active-only shock expiry are live; `dieselQuoteCentsPerL` derives price from catalog + shocks + market and no caller price enters a refuel/delivery tool.
- Verified present: catalog price authority, closed schemas, at-most-once posting, non-destructive rejections, observation and invariant coverage.
- Remaining caveat: D-01 full-tank winter swap destroys litres; D-02 fractional shortfall throws a harness error; D-03 overfill silently truncated; D-04 burn priced with the delivery fee and bulk tier; D-06 economics not attributable.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
