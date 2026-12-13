# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- Value is reachable end-to-end in source: `wean` -> weaned head/premium (`registry-livestock-followups.ts:1465+`) -> `process_livestock` graded lot (`animal-care.ts:1415+`) -> `sell_product` -> ledger cash/receivables + `livestock_sales` margin + processor reputation (`registry-livestock-sales.ts:1499-1540`).
- NAV: weaned head premium enters the scored livestock bucket through `totalWeanedHeadPremiumCents` (`src/farmbench/engine/observe.ts:605`; `src/farmbench/engine/scoring.ts:835,929,988,1011`), and unsold product lots sit in the inventory bucket.

## What is not established

- **No runtime probe was authorized** for this batch (workspace audit rules: source-only, no dispatcher probes, no live model provider). No fixed-seed `--seed 1` 365-day run was executed, so no observed cash/NAV delta is claimed. Runtime not re-probed.
- Whether a young-stock-only farm is profitable is not asserted; the catalog prices are low-confidence provisional.

## Fix / next step

When probing is authorized, run a `--seed 1` season script that: buys one beef herd and one swine herd, feeds to weaning age, calls `wean`, `process_livestock`, `sell_product`, and asserts (a) cash increases by the quoted revenue, (b) the lot disappears, (c) head is unchanged at sale, and (d) processor reputation moves once. Compare against the static call chain above.
