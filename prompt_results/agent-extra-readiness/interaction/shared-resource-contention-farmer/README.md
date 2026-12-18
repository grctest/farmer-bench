# Agentic-readiness audit index — "The shared-resource contention farmer"

## Narrow lens

Do contractor bookings made by an agent playing a 365-day season actually draw from a **bounded shared weekly crew-day pool**, with **one consistent cancellation penalty** across enterprises? The audit traces the public tool surface from orientation through settlement. It is *not* a whole-farm profitability review; home life, succession, and unrelated tech trees are out of scope.

## Method and constraints (read this first)

- **Source-verified only.** Every finding cites a current file/symbol pair and its live-caller chain (including the caller). No runtime dispatcher probe was executed.
- **Fixed-seed probe skipped.** The prompt's stage-8 `--seed 1` dispatcher probe was **not re-run**, per the operator's explicit instruction. Runtime behaviour was **not re-probed**; conclusions rest on static file/symbol evidence from the current tree.
- **No tests, no live model/LLM API, no subagents.** No `bun test`, no scoring run, no provider call, no delegated helpers were used.
- Prior report in this folder was treated as a historical lead only and re-verified line-by-line against current source; see "Resolved since prior audit" in `findings-and-fixes.md`.

## Verdict

**READY-WITH-CRITICAL-GAPS.** The *future/`bookOnly`* booking path is genuinely capacity-bounded and the 25% cancellation penalty is a single uniform rule applied by every settlement path. But the **immediate `hire_contractor` path never records its crew-day drawdown**, so repeated immediate bookings in the same week (e.g. two enterprises/fields) are not bounded by the pool, and the **next-year booking path mixes two years' pool contexts**. Under the prompt's narrow lens the pool is therefore only partly real, and exclusivity is partly cosmetic.

## Severity summary

| Severity | Count | IDs |
|---|---:|---|
| High | 2 | F1, F2 |
| Medium | 3 | F3, F4, F5 |
| Low | 3 | F6, F7, F8 |
| **Total** | **8** | F1–F8 |

## Stage documents (one per section 3 stage)

| Stage | Document | Question | Result |
|---|---|---|---|
| 1 — Orientation | [01-orientation.md](01-orientation.md) | Does the status view surface pool, booked share, quote, penalty, hiring tool before commitment? | Mostly yes; two misleading readouts |
| 2 — Pool baseline | [02-pool-baseline.md](02-pool-baseline.md) | Is `contractorPoolCrewDays` the true available pool? | No — raw seeded supply, not authoritative availability |
| 3 — Context feed | [03-context-feed.md](03-context-feed.md) | Does `contractorContext` accumulate prior drawdown into `bookContractor`? | Yes for future bookings, **no for immediate bookings** |
| 4 — First booking | [04-first-booking.md](04-first-booking.md) | Does `bookContractor`/tool commit a reservation and deduct crew days? | Future path commits; immediate path settles cash but leaves no drawdown record |
| 5 — Repeated bookings | [05-repeated-bookings.md](05-repeated-bookings.md) | Are repeat same-week bookings bounded? | Future path yes; **immediate path no (oversubscription)** |
| 6 — Cross-week booking | [06-cross-week-booking.md](06-cross-week-booking.md) | Independent per-week pools, no stale availability? | Within-year yes; **next-year path uses the wrong year's context** |
| 7 — Cancellation consistency | [07-cancellation-consistency.md](07-cancellation-consistency.md) | Same penalty rate for both enterprises? | Yes — one 25% rule on locked cost; one public helper disagrees |
| 8 — Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Probe shows bounded pool / consistent penalty? | Static evidence only; immediate exclusivity partly cosmetic |

## Consolidated findings

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, "Resolved since prior audit", and "Verified working (not findings)".

## Primary anchors

- Design: `lat.md/machinery-labor.md#Contractor capacity` (lines 77–87), `lat.md/scheduler.md#Capacity` (43–55) and `#Contractor service contracts` (176–184), `lat.md/compliance-trade.md#Specialty contracts and identity preservation` (71–77 — about crop contracts, **not** contractor bookings), root `README.md`.
- Engine: `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/custom-job-market.ts`.
- Tools: `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/foundation.ts`.
