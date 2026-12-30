# Prompt: The cull-cow-sale farmer

Audit of `prompts/sales-prompts/45-cull-cow-sale-farmer.md`, re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes.

## Verdict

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

## Method

- Evidence classes: `source-verified` (code path traced statically), `runtime-probed` (seed 1 dispatcher run), `gap` (not verified in this pass).
- Probes live in `probes/` with `*.output.txt` beside each script; they show the exact seed-1 numbers quoted above.
- Design docs read: `README.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md#Animal care`.
