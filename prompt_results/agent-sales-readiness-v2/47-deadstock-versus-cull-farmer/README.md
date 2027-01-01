# Prompt: The deadstock-versus-cull farmer

Audit of `prompts/sales-prompts/47-deadstock-versus-cull-farmer.md`, re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes.

## Verdict

**Pass (post-implementation, 2026-12-31) — the deadstock lens now gates sales, surfaces its deadline without a predation opt-in, and the cull sale remains the only revenue path.**

All findings F-01 through F-15 raised by the 2026-12-29 audit are implemented and verified by the fixed-seed probes and focused regression tests; F-16 (full 365-day fixed-seed season) is environment-blocked by the task budget (a 365-day sweep is explicitly excluded from this pass). The original audit verdict is retained below for provenance.

- **Cull sale works and is the only revenue path.** `manage_livestock action:sell` prices from state (`cullQuoteForHerd` → `cullPriceCurve` → welfare → commission), rejects caller price marks, rejects a `cullClass: 'prime'` upgrade, stamps a deterministic `settlementTicketId`, and posts real cash and book-value removal. `cull_livestock` now settles through the same engine quote (seed-1 layer: both quote 124c/head).
- **Deadstock blocks a live sale from real mortality.** A death movement (even after the SEIR detail tick drops the per-head row) now makes `livestockSaleGate` return `DEADSTOCK_NOT_SALEABLE` before any cash is posted; `husbandry_task task:dispose` clears the gate and the sale then settles.
- **Deadline enforcement uses the oldest carcass.** `disposalClock`, `staleDisposalClock`, `deadStockDisposalGate` and the waste inspection all read the oldest outstanding death with severity-scaled hours; `deadStockDisposalGate` reads disease severity as well as health.
- **Orientation surfaces the deadstock lens.** `sales.disposal` and `sales.culls` are in `SALES_SLICE_FLOOR`, the disposal slice names `husbandry_task action:dispose`, and a carcass alert fires for any herd with an undisposed carcass regardless of the predation seam.
- **One disposal price schedule.** Both `husbandry_task task:dispose` and `manage_predation action=dispose` charge `DISPOSAL_METHODS`; a zero-carcass `husbandry_task task:dispose` is a zero-cost `OK`, and `manage_predation action=dispose` clears dead rows too.
- **No 365-day season sweep.** Per task budget a full-year `--seed 1` sweep was not run; short-horizon seed-1 evidence is recorded in this folder.

## Original audit verdict (2026-12-29, retained for provenance)

**Fail — the live cull sale is real, but the deadstock side of this lens neither gates sales nor surfaces to the agent.**

- **Cull sale works.** `manage_livestock action:sell` (`src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`) is exposed, reachable via `invokeTool`, prices from state (`cullQuoteForHerd` → `cullPriceCurve` → welfare → commission), rejects caller `priceCentsPerHead` / `priceCentsPerKg` in `ignoredArgs`, rejects a `cullClass: 'prime'` upgrade in `rejectedCullArgs`, and posts real cash and book-value removal. Seed-1 layer sale: 124c/head, 118c net, `priceSource: cull-value-default`, cash +118c.
- **Deadstock is cost/compliance-only, never revenue.** `husbandry_task task:dispose` charged 7,500c (2,500 care + 5,000 renderer) and cleared the carcass and the dead per-head row; `manage_predation action=dispose` charged 1,800c. No path pays cash for deadstock.
- **Deadstock does not block a live sale.** Seed-1 night mortality produced death movement `MV-H-001-1` (3 head) with `uncollectedCarcassCount = 1`, yet `manage_livestock action:sell {head:1}` returned `OK` and posted +128c, because the SEIR detail tick drops dead rows from `herd.individuals` before the sale gate reads them.
- **Deadline enforcement is self-defeating.** `disposalClock` / `staleDisposalClock` time the **latest** undisposed death (not the oldest), so nightly mortality resets the deadline; the day-5 `DISPOSAL_DUE` preview (3,375c) never charged after the next Night.
- **Orientation fails.** `get_observation` never returns `sales.disposal` or `sales.culls` (both pruned under the 900-char `SALES_SLICE_CHAR_BUDGET`), carcass alerts exist only after the herd opts into `manage_predation`, and the disposal slice's `enablingTool: 'manage_livestock'` has no `dispose` action (`VALIDATION_ERROR`).
- **Two disposal outlets disagree.** `manage_predation action=dispose` records the care task but does not clear per-head dead rows, so a sale stays `DEADSTOCK_NOT_SALEABLE` after paying; the fee schedules also differ (5,000c vs 1,800c render).

## Evidence summary

| Check | Result | Class |
|---|---|---|
| `deadStockDeadlineHours` / `deadStockCompliance` live callers | `predation.ts#deadStockDisposalGate`, `observe-views.ts` disposal slice, `livestock-husbandry.ts#disposalClock` + `#staleDisposalClock`, `waste-system.ts` night inspection | source-verified |
| Severity-scaled deadline | `deadStockDeadlineHours(0.5) = 48h`; compliance true at 48h, false at 49h | runtime-probed (seed 1) |
| Deadstock blocks live sale | **No** — sale `OK`, cash +128c with `uncollectedCarcassCount = 1` | runtime-probed (seed 1) |
| Dead individual in table → gate | **Yes** — scoped and unscoped sales both `DEADSTOCK_NOT_SALEABLE`, cash 0 | runtime-probed (seed 1) |
| Disposal path | `husbandry_task task:dispose` OK, −7,500c, clears dead row; `manage_predation action=dispose` OK, −1,800c, dead row remains | runtime-probed (seed 1) |
| Disposal still blocked after `manage_predation` dispose | **Yes** — `DEADSTOCK_NOT_SALEABLE` after paying 1,800c | runtime-probed (seed 1) |
| Caller price rejected on cull sale | **Yes** — `ignoredArgs`, `priceSource: cull-value-default` | runtime-probed (seed 1) |
| Observation surfaces disposal/culls | **No** — both pruned from bounded sales | runtime-probed (seed 1) |
| Compounding / late-disposal enforcement | Late single death previews `DISPOSAL_DUE` 3,375c; grid resets when a newer death exists | runtime-probed (seed 1) |
| 365-day fixed-seed season | **not evidenced** — capped at 6 simulated days | gap |

## Report contents

- [verification.md](verification.md) — anchor/live-caller table and probe inventory
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes
- [01-orientation.md](01-orientation.md) — `buildObservation` deadstock, deadline and cull surface
- [02-deadstock-clock.md](02-deadstock-clock.md) — `deadStockDeadlineHours` and the live deadline clock
- [03-compliance-gate.md](03-compliance-gate.md) — `deadStockCompliance` and what non-compliance mutates
- [04-disposal-path.md](04-disposal-path.md) — the two disposal tools and their settled costs
- [05-cull-path.md](05-cull-path.md) — live cull eligibility, `saleGateForHerd`, cull quote
- [06-sale-call.md](06-sale-call.md) — `sellLivestock` and caller-price rejection
- [07-negative-test.md](07-negative-test.md) — selling deadstock, explicit versus silent failure
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, NAV, standing and the season gap

## Method

- Evidence classes: `source-verified` (code path traced), `runtime-probed` (fixed seed 1 dispatcher runs), `gap` (not verified in this pass).
- Probes: `probes/probe-deadstock-vs-cull.ts` and `probes/probe-deadstock-cull-notices.ts` with raw outputs beside them.
- Design docs read: `README.md`, `lat.md/environmental-systems.md` (Waste handling), `lat.md/livestock.md`, `lat.md/compliance-trade.md`.
- No live model provider was invoked; no 365-day tick loop was run (audit budget).