# Stage 6 — Tool route

`open_option` and `settle_option` are registered in the canonical advanced-systems registry, dispatched as real mutations, and post balanced cash/marketing/margin ledger entries. The route is healthy; the remaining seams are catalog-expiry metadata that the route never resolves and a caller-chosen position id with no duplicate guard.

## What works

- Registration: `openOptionTool` (`src/farmbench/tools/registry/advanced-systems.ts:568`) and `settleOptionTool` (`:750`) are included in `advancedSystemsToolEntries` at `:1777-1778`; both use `domain: 'options'`, `phase: '*'`. [[lat.md/tool-domains#Registry groups]]
- `open_option` validates contract id, side, quantity and strike, checks insufficient funds before posting (`:648-652`), then posts premium and short margin through `postLedgerEntry` and recomputes `cashCents` (`:650-748`).
- `settle_option` looks up the position, marks to the **engine** price (`:772-776`), settles with `settleOptionPosition` (`:784-790`), posts settlement cash and margin release (`:802-852`), and mutates `options.positions` (`:854-867`).
- The scripted driver exercises both tools (`src/farmbench/runner/scripted.ts:1057,1067`) in the named `futures_options_settlement` mechanic scenario, which the committed artifact records as `outcome: completed` with positive cash flow (`docs/reference/scripted-year-baseline.json`).

## What is broken or missing for an AI agent

- **F-03:** `open_option` defaults `expiresDay` to `contract.expiry_day` (`advanced-systems.ts:597`) and `openOptionPosition` defaults similarly (`options.ts:174`); with catalog contracts named for December/November/July but `expiry_day: 20`, an unqualified open after day 20 fails `VALIDATION_ERROR`. `expiry_month`/`contract_size` remain schema-only (`schemas.ts:943,948`).
- **F-04:** a caller-supplied `positionId` is accepted verbatim at `:594` and appended at `:710-714` without a duplicate check; a later `settle_option` uses `.find()` (`:761`), so duplicate ids settle an ambiguous position.
- The `settle_option` description string is truncated in source (`:756`-area), a cosmetic authoring defect that can confuse schema consumers.

## How to fix

- Resolve the default expiry to the first catalog month occurrence after opening within the 365-day horizon; echo the resolved expiry and contract sizing in `open_option` data, and use `contract_size` or delete it from the schema.
- Generate ids server-side (ignore a caller `positionId`, report it in `ignoredArgs`) or reject duplicates before appending.
- Restore a complete tool description string and regenerate the tool manifest.

## Evidence

Source-verified: `advanced-systems.ts:568-748,750-870,1777-1778`; `options.ts:174`; `schemas.ts:943,948`; `scripted.ts:1057,1067`; `docs/reference/scripted-year-baseline.json`. Runtime probe unavailable (EIO), see folder README.
