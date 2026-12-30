# Prompt: The collateral lien sale guard farmer

Audit of FarmBench's pledged-collateral sale blocking and cash-moving covenant remedy under the narrow systems lens "pledged assets cannot be sold and covenant remedies change cash rather than only emitting notices". Re-derived from the current tree and a fixed-seed seed-1 probe on 2026-12-29 for `prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`.

## Verdict

**Pass (narrow lens), with secondary seams.** The core guarantee holds end-to-end: a pledged asset is blocked at every sale handler with `SALE_REQUIRES_LIEN_RELEASE` until a payoff-gated `release_lien`, and a covenant breach posts a real balanced ledger entry that debits cash and steps the spread. Remaining issues are observability and dead-branch seams (no lot badge on inventory readouts; `no_collateral_sale_without_consent` has no writer; `memo_only` lien lock has no runtime path; the rate step-up is band-clamped on the seed-1 baseline).

- Pledged sale blocked: **pass** (runtime-probed + 19 passing unit tests).
- Lien guard gates real handlers: **pass** (15+ live call sites).
- Covenant check on live state: **pass** (`covenantsNight` → `checkLenderCovenants`, runtime-probed at day 306).
- Remedy debits cash via balanced posting: **pass** (`POST-000002`, 25,000 c; cash 10000000 → 9975000).
- Cure window idempotent and default after day 313: **pass**.
- Pledge/lien observability: **partial** (via `get_lender_status`; missing on `get_inventory`).
- Year-scale evidence: **limited** (365-day live dispatcher year not run; committed seed-1 reference does not exercise pledges).

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Pledge via public tools | pass | `record_warehouse_receipt` → `pledge_collateral`; `get_lender_status.pledgedCollateral` |
| Pledged sale refused | pass | `sell_product` → `SALE_REQUIRES_LIEN_RELEASE`, no cash/state change |
| Release requires payoff | pass | `release_lien` refused before `pay_off_lien`, accepted after |
| Guard call sites | pass | `markets.ts`, `market-channels.ts`, `logistics.ts`, `structures.ts`, `leases.ts`, `settlement-guard.ts` |
| Covenant breach detected | pass | `checkLenderCovenants` at day 306: `insurance_maintained` |
| Covenant fee moves cash | pass | `POST-000002` debit `professional_fees` / credit `cash` 25,000 c |
| Cure window / default | pass | day 307 delta 0; day 314 `covenant_default:0` |
| `sell_product` lot-id fix | pass | `markets.ts:1466` uses `saleLot.id` |
| Unit tests | pass | 19 pass / 0 fail |
| Lot badge on inventory | fail / missing | `get_inventory` returns raw lots (F1) |

## Report contents

- [verification.md](verification.md) — evidence classes, probe stages, live-caller table, tests, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with symbol-level fixes
- [01-orientation.md](01-orientation.md) — docs, tools and pledge visibility
- [02-pledge.md](02-pledge.md) — warehouse receipt and pledge
- [03-sale-probe.md](03-sale-probe.md) — pledged sale attempt and guarded outlets
- [04-lien-guard.md](04-lien-guard.md) — `lienSaleGuard`, `lienSaleStatusForLot`, `fishLienSaleGuard`
- [05-covenant-check.md](05-covenant-check.md) — `checkLenderCovenants` and live callers
- [06-remedy-probe.md](06-remedy-probe.md) — waiver fee, rate step-up, cure window
- [07-settlement.md](07-settlement.md) — ledger posting and cash reconciliation
- [08-evidence-settlement.md](08-evidence-settlement.md) — seed-1 probe summary and year-scale evidence

## Method

- Evidence classes: `source-verified`, `runtime-probed`, `test-verified`, `committed-artifact`.
- Probe: `probes/probe-collateral-lien.seed1.ts` → `probes/probe-collateral-lien.seed1.out`.
- Fixed seed: `1`. No finance, ledger or marker state was patched by hand.
- A complete 365-day live dispatcher year was not run (roughly 10 s per simulated day); year-scale claims rest on source verification and `docs/reference/scripted-year-baseline.json`.
