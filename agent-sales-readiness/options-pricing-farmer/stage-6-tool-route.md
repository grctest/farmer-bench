# Stage 6 — Tool route

Both dispatcher actions are exposed, reachable and state-mutating: `open_option` posts premium/margin to the ledger and appends a position; `settle_option` posts realized cash/margin release and flips status. The registry and schema-fallback chains are intact. The route's weak point is expiry handling — the catalog's `expiry_month` and `contract_size` are never used, and the default expiry (day 20 of the opening year) makes an unqualified open fail for most of the season.

## What works

- `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:1710-1729`) contains `optionsTool` (order 111), `openOptionTool` (order 121, `:577-721`) and `settleOptionTool` (order 122, `:723-856`), and the array is spread into the canonical registry at `src/farmbench/tools/registry.ts:180-182`. `registry-inventory.test.ts:172,277,387` lists all three tools. [[lat.md/tool-catalog#Info, compliance, and systems]]
- `open_option` mutates real state: it validates the contract (`:588-595`), builds the position (`:607-621`), rejects insufficient cash (`:637-643`), posts balanced premium and margin entries (`:644-701`), appends the position and rewrites `finance.cashCents` (`:702-718`). The seed-1 probe returned `code:'OK'` with a persisted position and cash change of −5,500,000¢ for a short.
- `settle_option` also mutates: it finds the position (`:734-741`), computes an engine-marked settlement (`:748-763`), posts settlement and margin-release entries (`:764-823`), and replaces the position with `settlement.position` (`:824-840`). The probe returned `code:'OK'` and `status:'exercised'`.
- Phase gating is permissive (`phase:'*'` on all three tools) and argument keys are exposed through `input-schema-fallbacks.json#tools.open_option` / `#tools.settle_option`, so a typed provider caller can actually send the arguments ([[lat.md/tool-domains#Schema fallbacks]]).

## What is broken or missing for an AI agent

- **F-05 — default expiry is wrong for most of the year.** `openOptionPosition` defaults `expiresYearIndex` to the opening year and `expiresDay` to `contract.expiry_day` (20) (`src/farmbench/engine/options.ts:75-76`), then throws if expiry precedes opening (`:77-90`). Grep confirms `expiry_month` appears only in `src/farmbench/catalog/schemas.ts:948` and `contract_size` has no engine usage at all. So a December corn call opened after day 20 with no explicit `expiresDay` returns `VALIDATION_ERROR`, and even a supplied expiry ignores the contract's named month.
- **Work-order/no-op confusion risk.** These tools are direct mutations, not work orders: there is no `maybeActivateCropWorkOrder`-style binding or `enablingTool` return for a queued proposal (contrast [[lat.md/tool-domains#Work-order tools]]). An agent cannot preview state impact with `dry_run` — `options` is not in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:191-202`) — so it must commit to learn the ledger effect.
- **Batch/contract sizing is implicit.** The catalog's `contract_size: 5000` bu is never applied; `quantity` alone drives premium and margin (`options.ts:40-64`). An agent following a real options playbook will size by contracts and get 5,000× less exposure than expected.
- **Settlement result `realizedCents` is gross, not net P&L.** `settleOptionPosition` sets `realizedCents = cashCents` (`options.ts:238-241,251-254`), which for an exercised short includes returned premium; the tool reports `cashDeltaCents` separately (`advanced-systems.ts:845-848`). An agent optimizing on `realizedCents` would misread performance. [[lat.md/scoring#NAV and outcomes]]

## How to fix

- Derive the default expiry from `expiry_month`/`expiry_day` in `openOptionPosition` (`options.ts:75-76`) — e.g. the first occurrence strictly after `openedDay` within the 365-day horizon — and echo resolved `expiry` and `contractSize` in `open_option` result data; add `options` to `DRY_RUN_DOMAINS` (`registry.ts:191-202`) if the handlers support cloned state.
- Apply `contract_size` as an explicit multiplier in `optionPremiumTotalCents`/`optionMarginCents`, or remove it from `OptionContractDefinitionSchema` (`src/farmbench/catalog/schemas.ts:936-953`) so the catalog stops implying a multiplier the engine ignores.
- Report net P&L (`cashDeltaCents`) as `realizedCents` for an exercised position, keeping gross `cashCents` under a separate field.

## Evidence

Seed-1 probe: `open_option` → `OK` status open, cash −5,500,000¢; `settle_option` → `OK` status exercised with `ignoredArgs:['underlyingPriceCents']`. Source-verified: `advanced-systems.ts:577-856,1710-1729`; `registry.ts:180-182,191-202`; `options.ts:40-64,75-90,207-257`; `catalog/schemas.ts:936-953`; `catalog/data/options/contracts.json`. Probe ran successfully (folder README, F-11).
