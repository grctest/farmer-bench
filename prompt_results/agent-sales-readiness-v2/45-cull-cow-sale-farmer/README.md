# Prompt: The cull-cow-sale farmer

Audit of `prompts/sales-prompts/45-cull-cow-sale-farmer.md`, re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes.

## Verdict (post-implementation, 2026-12-31)

**Pass, with one environment-blocked evidence gap.** Every code, wiring and
public-surface defect originally flagged — F-01, F-02, F-03, F-04, F-05, F-06,
F-07, F-08, F-09, F-11 and F-12 — is implemented and verified by the fixed-seed
(`--seed 1`) dispatcher probe (`probes/probe-v2-fixed.ts`) and
`tests/unit/agent-sales-readiness-v2-cull-cow-sale-farmer.test.ts`. Both cull
outlets now settle the same engine curve quote, both reach the transport-welfare
machine, `get_observation.sales.culls` survives the sales budget,
`get_herd_status` publishes the state-derived cull class and quote,
`sell_cull` names the no-counterparty outlet, `get_cull_quote` names the same
outlet, and every live-head settlement carries a deterministic ticket id.

The one open item is **F-10 (full 365-day season evidence)**: it is **Blocked**
in this environment because the starting state now trips a livestock invariant
on the first Night tick (`herd H-001 head must equal the living individual rows`)
from an unrelated in-flight tree change; no cull sale is involved. The exact
failing command and evidence are recorded in `verification.md` and
`findings-and-fixes.md`.

## Original audit verdict (2026-12-29, retained for provenance)

**Fail with a live core path** — the no-counterparty cull sale is reachable and settles real cash, but two public cull outlets disagree and one of them (`cull_livestock`) bypasses the engine price curve.

- `manage_livestock action:sell` (`src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`) is exposed, reachable through `invokeTool`, prices off `defaultCullPriceCentsPerHead` + `cullPriceCurve` + welfare + commission, rejects caller prices (`ignoredArgs`) and caller class upgrades (`rejectedCullArgs`), runs the standstill/withdrawal/clinical-sick gate, and posts real cash into the ledger.
- **Critical defect:** the sibling tool `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts`, order 92) sells the same herd at `defaultCullPriceCentsPerHead` with **no `cullPriceCurve`**, no welfare multiplier and no commission. On a seed-1 high-SCC dairy cow it paid **106,015¢/head** where `manage_livestock action:sell` paid **65,072¢/head** — a ~63% value mint on the same herd, same day.
- Orientation fails: `get_observation` never surfaces `sales.culls` (pruned by the 900-char sales budget), and `get_cull_quote` ignores state-derived cull class and condition score, quoting 111,840¢/head for a cow the settlement prices at 65,072¢/head.
- Transport welfare and the standstill/withdrawal gates are real (they change payouts and block sales), but transport choice is only reachable on the `manage_livestock` outlet (`cull_livestock` hardcodes standard/4h and ignores the caller).

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Anchor symbols resolve in `src/` | 6/6 | source-verified |
| `sellLivestock` reachable via dispatcher (`manage_livestock action:sell`) | yes, `OK`, cash +262,735 | runtime-probed (seed 1) |
| Caller `priceCentsPerHead` / `priceCentsPerKg` rejected | yes, echoed in `ignoredArgs` | runtime-probed (seed 1) |
| Caller `cullClass: 'prime'` upgrade rejected | yes, `rejectedCullArgs` | runtime-probed (seed 1) |
| `defaultCullPriceCentsPerHead` live callers | many (`sellLivestock`, `cull_livestock`, `get_cull_quote`, observation, `send_to_processing`, `market-rhythm`) | source-verified |
| `cullPriceCurve` authoritative at settlement | only in `sellLivestock` / `cullQuoteForHerd`; **bypassed by `cull_livestock`** | runtime-probed (seed 1) |
| Standstill gate blocks a cull | yes, `STANDSTILL_BLOCK` (both outlets) | runtime-probed (seed 1) |
| Withdrawal gate blocks a cull | yes, `WITHDRAWAL_BLOCKED` | runtime-probed (seed 1) |
| Transport welfare changes outcome | yes: careful 371,691 vs poor 262,735 net; `welfareViolation: true` | runtime-probed (seed 1) |
| Welfare/standing settlement | buyer standing 50 → 54, ledger balanced, NAV reflects cash | runtime-probed (seed 1) |
| `sales.culls` surfaced in observation | **no** — pruned by `SALES_SLICE_CHAR_BUDGET` (900) | runtime-probed (seed 1) |
| `get_cull_quote` matches state class/condition | **no** — quotes prime, ignores condition | runtime-probed (seed 1) |
| 365-day cull-sale season | **not evidenced** — capped at 15 Night ticks | gap |

## Report contents

- [verification.md](verification.md) — anchor/live-caller table and probe inventory
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md) — `buildObservation` herd/cull/price surface
- [02-cull-selection.md](02-cull-selection.md) — cull eligibility and the price attributes
- [03-engine-price-curve.md](03-engine-price-curve.md) — `defaultCullPriceCentsPerHead` + `cullPriceCurve`
- [04-standstill-gate.md](04-standstill-gate.md) — `saleGateForHerd` / `livestockSaleGate`
- [05-transport-welfare.md](05-transport-welfare.md) — `transportWelfare`
- [06-sale-call.md](06-sale-call.md) — `manage_livestock action:sell` and the `cull_livestock` duplicate
- [07-settlement-ticket.md](07-settlement-ticket.md) — cash/book-value posting and herd mutation
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, standing, NAV and the season gap
- `probes/probe-v2-fixed.ts` / `probes/probe-v2-fixed.output.txt` — post-implementation fixed-seed evidence (added 2026-12-31)

## Method

- Evidence classes: `source-verified` (code path traced statically), `runtime-probed` (seed 1 dispatcher run), `gap` (not verified in this pass).
- Probes live in `probes/` with `*.output.txt` beside each script; they show the exact seed-1 numbers quoted above.
- Design docs read: `README.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md#Animal care`.
