# Findings and fixes — options-pricing farmer

Severity-ranked findings from a source-verified v2 re-audit of the option premium / mark / margin-call loop. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; registration, schema fallbacks, night wiring, ledger postings and NAV were checked separately. The intended fixed-seed probe could not run (`bun run farmbench smoke --seed 1` failed with injected `EIO reading ...` errors), so no runtime value is fabricated: profit evidence rests on `docs/reference/scripted-year-baseline.json` and the mechanic-scenario assertions in `tests/unit/runner/p0-driver-evidence.test.ts`. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Intrinsic + sqrt-time premium, nightly engine marks, reachable 20% margin calls, cash settlement and a NAV margin bucket are all live; the v1 suspect seam is fixed. | 2–5, 8 |
| F-02 | Medium-High | No contract-discovery tool: `catalog.options.contracts` is read only inside `open_option` and never returned; an empty-book agent must guess ids and strike bands. | 1, 6 |
| F-03 | Medium-High | `expiry_month`/`contract_size` are schema-only; default expiry is `expiry_day: 20`, so an unqualified December call opened after day 20 fails validation. | 1, 6 |
| F-04 | Medium | Caller-controlled `exercise` is still honoured, and a caller `positionId` is appended without a duplicate check, making realization timing and identity ambiguous. | 6, 7 |
| F-05 | Low | Option notices have no enabling tool; `NOTICE_TOOL_BY_CODE` has no `OPTION_*` code even though the position slice points at `settle_option`. | 1, 5 |
| F-06 | Medium-High | No profitable fixed seed or option-weighted counterfactual; published profit prose drifts from the committed artifact. | 8 |
| F-07 | Info | Runtime seed-1 probe unreproducible (EIO / 9p); no runtime value is claimed. | all |

## F-01 — Info (verified working mechanics)

- **Evidence:** `quoteOptionPremiumCents` (`src/farmbench/engine/options.ts:64-106`) adds call/put intrinsic value and `sqrt(remaining/total)` time value from `optionTimeValueCents` (`:250-283`) over a catalog floor; it is reached from `optionPremiumCentsPerUnit` (`:114-131`) → `openOptionPosition` (`:180-186`) → `open_option` (`src/farmbench/tools/registry/advanced-systems.ts:568-748`), which posts premium/margin to `cash`. Marks persist via `optionNightMark` (`:314-334`) and `markOptionsToMarket` (`src/farmbench/engine/market-system.ts:1132-1158`, called at `:255`). Margin calls post cash via `postOptionMarginCalls` (`:1167-1214`, called at `:256`) and `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:153-203`, wired at `src/farmbench/engine/finance-system.ts:113`). NAV includes `margin` (`src/farmbench/engine/scoring.ts:408-515`). [[lat.md/enterprise-economics#Options and negotiation]]
- **Effect:** premium responds to the underlying and decays with time; marks are auditable from state; a short position can be called; an open short's margin is not a NAV hole. `settle_option` (`:750-870`) and auto-settle (`financial-lifecycle.ts:81-126`) post realized cash.
- **Fix:** none required; keep the rate-alignment comment and NAV bucket under regression tests.

## F-02 — Medium-High — no contract-discovery tool

- **Evidence:** `context?.catalog?.options?.contracts` is read only at `src/farmbench/tools/registry/advanced-systems.ts:573-577` inside `open_option`, where a caller id is matched and discarded; `get_options` shows only existing positions (`observe.ts:595-643`). No tool name matching `get_option_contracts` exists in `src/`. [[lat.md/tool-catalog#Info, compliance, and systems]]
- **Effect:** with an empty book, an agent cannot learn legal contract ids, strike bands or premium/margin percentages; it must guess strings, which is not agentic orientation.
- **Fix:** add a read-only `get_option_contracts` tool projecting id, kind, underlying, strike band, premium/margin percentages and resolved expiry from `catalog.options.contracts`, and attach it to an empty-book opportunity in `buildObservation`.

## F-03 — Medium-High — catalogue expiry and sizing metadata are inert

- **Evidence:** `expiry_month` and `contract_size` exist only in the catalog schema (`src/farmbench/catalog/schemas.ts:943,948`); `openOptionPosition` defaults `expiresDay` to `contract.expiry_day` (`src/farmbench/engine/options.ts:174`) and `open_option` does the same (`src/farmbench/tools/registry/advanced-systems.ts:597`), then validates expiry ≥ open (`options.ts:195-200`). Catalog contracts name months but set `expiry_day: 20`.
- **Effect:** a December call opened after day 20 with no explicit expiry fails `VALIDATION_ERROR`; sizing is always caller `quantity`, never `contract_size`.
- **Fix:** resolve the default to the first named-month date after opening inside the 365-day horizon; echo resolved expiry and sizing in `open_option` data; either apply `contract_size` or remove it from the schema.

## F-04 — Medium — caller-controlled exercise and position id

- **Evidence:** `settle_option` uses `typeof input['exercise'] === 'boolean' ? input['exercise'] : ...` (`src/farmbench/tools/registry/advanced-systems.ts:781-782`) instead of `shouldExerciseOption` (`src/farmbench/engine/options.ts:347-355`); `open_option` accepts a caller `positionId` at `:594` and appends at `:710-714` without checking existing ids, while `settle_option` finds by `.find()` at `:761`. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent can force an early/late realization contrary to the engine's rational-exercise rule, and duplicate ids make settlement target the wrong position.
- **Fix:** ignore caller `exercise` (or gate an explicit override with a published band) and report it in `ignoredArgs`; generate ids server-side or reject duplicates before appending.

## F-05 — Low — option notices lack enabling tools

- **Evidence:** `NOTICE_TOOL_BY_CODE` and `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1435`, consumed at `src/farmbench/engine/observe-views.ts:1843`) contain no `OPTION_MARGIN_CALL`/`OPTION_AUTO_SETTLED` entry, although `observe-views.ts:452` already sets `enablingTool: 'settle_option'` on the option position row.
- **Effect:** the margin-call notice is observable but not clickable through to the response tool.
- **Fix:** map `OPTION_MARGIN_CALL` and `OPTION_AUTO_SETTLED` to `settle_option` (or a new `fund_margin` action) and surface `marginCallCents` on the option observation row.

## F-06 — Medium-High — no profitable option lens; artifact/prose drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records seed-1/2/3 profitCents −470,673 / +883,993 / +1,511,275, `profitable:false/true/true`; the `futures_options_settlement` mechanic scenario has `profitCents:-3` and `outcome:completed`. `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 instead. The scripted option use is a two-step tool probe (`src/farmbench/runner/scripted.ts:1057-1067`), not a strategy scenario.
- **Effect:** even correct option math cannot be shown to move the score, and an agent reading docs disagrees with the committed artifact.
- **Fix:** add a long/short/no-option counterfactual with a published NAV band; regenerate README/CHANGELOG/lat prose from the artifact and keep `scripts/check-reference-year.ts` authoritative. [[lat.md/validity#Publication gates]]

## F-07 — Info — runtime probe unreproducible

- **Evidence:** `node_modules/.bin/bun run farmbench smoke --seed 1` failed on three consecutive attempts with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/report.ts"`, then `EIO reading ".../smoke.ts"`, then `Module not found .../src/farmbench/cli.ts`, then a shell-level `Input/output error` (shared 9p mount). No live model provider was invoked.
- **Effect:** no runtime dispatcher value can be reported; all findings are source-verified or artifact-backed.
- **Fix:** re-run in an environment with a local filesystem once the mount is stable and append verbatim values; do not infer probe results.

## Resolved since v1

These v1 gaps were re-opened in current source and are **not** reported above:

- **v1 F-01 flat premium** — now intrinsic + sqrt-time via `src/farmbench/engine/options.ts:64-131` and the live `open_option` chain (`advanced-systems.ts:586-743`).
- **v1 F-02 no nightly marks** — persisted fields at `options.ts:5-18`, writer `market-system.ts:1132-1158` wired at `:255`.
- **v1 F-03 unreachable margin call** — option-specific 20% rate at `options.ts:303-308`, live callers `market-system.ts:1167-1214` (`:256`) and `financial-lifecycle.ts:153-203`.
- **v1 F-06 NAV omits margin** — bucket at `scoring.ts:408,436,473,494,515`.
- **v1 F-07 dead `structuredMarketingPayoffCents` / theta unrealized** — live caller `advanced-systems.ts:1020`; theta in both the quote (`:91-104`) and the mark (`:274`).
- **v1 F-10 verified mechanics** — registration at `advanced-systems.ts:1777-1778`, auto-settle at `financial-lifecycle.ts:81-126`, caller mark ignored at `advanced-systems.ts:778,866-869`.

## Recommended fix order

1. **F-02** — add `get_option_contracts` so the agent can orient and legally open a position.
2. **F-03** — resolve expiry from catalog month metadata and surface contract sizing.
3. **F-04** — remove caller control of `exercise` and guard duplicate `positionId`s.
4. **F-06** — publish an option counterfactual and reconcile docs with the committed artifact.
5. **F-05, F-07** — add notice enabling tools and re-run a fixed-seed probe when the mount permits.
