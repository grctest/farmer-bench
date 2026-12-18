# Seed-production farmer — agent-readiness audit (v6 re-run)

Audit of the **certified-seed production strategy** (seed SKU as the product) against the **current** `/workspace/farmer-bench` source. This is a source-verified, static audit. No test command, full check chain, live model provider, or fixed-seed dispatcher probe was executed (the operator forbids tests and did not authorize a runtime probe). Runtime behavior is therefore **not re-probed**; all claims are labelled `source-verified`, `committed-artifact`, or `historical`.

## Persona and scope anchor

| Item | Value | Evidence class |
|---|---|---|
| Fixed seed | `scenario-farm-year` (shipped scenario seed) adopted as the analytic anchor; an additional label `seed-production-farmer-v6` is used only as a report tag, **not** executed | source-verified (`scenario-library.ts#SCENARIOS` farm-year-1y) |
| Ruleset | `realism_v1` — the only ruleset; `resolveRunConfig` forces it | source-verified (`run-config.ts#resolveRunConfig`, `lat.md/architecture.md#Rulesets and comparability`) |
| Opening scenario | `farm-year-1y`, driver `scripted_farm_year`, standard difficulty | source-verified (`scenario-library.ts#SCENARIOS`) |
| Horizon | 365 days / 4 phases / 1,460 ticks | source-verified (`calendar.ts#DAYS_PER_CROP_YEAR`, `lat.md/simulation.md#Absolute day and horizons`) |
| Runtime evidence | **None** — no dispatcher invocation, no LLM, no tests | not re-probed |

Seed 1 / generic reference profitability is explicitly **not** used as proof. The committed scripted-year baseline (`docs/reference/scripted-year-baseline.json`) reports all sampled seeds unprofitable (`validity-evidence.md#Baselines`, `committed-artifact`) and contains no certified-seed lane.

## Gate vocabulary

A stage is **fully functional** only if all applicable gates pass: Exposed, Reachable, Executed, Effective, Observable & recoverable, Settled & durable, Repeatable & economical (prompt §3). Technical support and economic viability are reported separately (stage 5).

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity and isolation | [stage-1-identity-and-isolation.md](stage-1-identity-and-isolation.md) | Partial — SKU helpers live, but gate only fires with a contract; seed identity does not survive harvest |
| 2. Purity gates | [stage-2-purity-gates.md](stage-2-purity-gates.md) | Partial — isolation value caller-forged; refuge gate dead |
| 3. Saved seed | [stage-3-saved-seed.md](stage-3-saved-seed.md) | Broken — fine non-idempotent; caller can mint saved seed as licensed |
| 4. Relicensing | [stage-4-relicensing.md](stage-4-relicensing.md) | Tool reachable but receipt is cosmetic and call is non-idempotent |
| 5. Profit and recurrence | [stage-5-profit-and-recurrence.md](stage-5-profit-and-recurrence.md) | Failed — no sale/settlement path for a certified seed lot |

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, positive/negative regression scenarios, and **Resolved since prior audit**.
- [verification.md](verification.md) — symbol/caller verification, evidence classes, probe status, and what was deliberately not run.

## Headline result

**Critical (1):** SP-02 — there is no conditioning or sale path for certified seed lots. `SeedLotState` is minted only by `order_input` (an *input* purchase) and by emergency replant; harvest always produces a grain lot (`harvestToInventory` sets `productId = cropId`, no `seedLot`). No registered tool sells a seed SKU. The strategy cannot settle revenue.

**High (4):** SP-01 non-idempotent stewardship fine; SP-03 `seedSkuGateMet` fails open with no/unknown programme id; SP-05 caller `traitLicensed` mints saved seed as licensed; SP-06 isolation purity gate fed by a caller-supplied distance.

**Medium (2):** SP-04 `relicense_seed` clears via a self-issued application-string receipt; SP-07 published refuge share never gates an order or lot.

No source, test, catalog, config, or `lat.md/` file was modified by this audit.
