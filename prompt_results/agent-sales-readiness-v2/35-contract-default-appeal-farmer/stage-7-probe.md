# Stage 7 — Probe

**Status: no completed runtime or paired reference probe.**

A fixed-seed dispatcher probe was attempted with `createRun({seed:'1'})`/`createSession`/`invokeTool` under a Node ESM loader with a `bun:sqlite` shim. It never reached tool dispatch (repeated `EIO` on `node_modules` ESM files and a full `/tmp` tmpfs), and Bun 1.3.14 is not installed. No live model was invoked and no tool result is claimed from the attempt.

Source-verified expected comparison (not observed):

- **Default run without appeal:** `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:754`) posts `receivableCents × 0.5` into cash at `:776-811`, writes `buyer_default:<id>` at `:1286`, lowers standing/reputation at `:875-941`, and emits a write-off notice (`:916-927`). Cash stays at the haircut level.
- **Same default with a successful appeal:** `appeal_contract_default` (`tools/registry/market-channels.ts:141-305`) charges 25,000c, clears the marker and blacklist, and restores standing/reputation (`:208-288`). It posts no positive cash entry — the 50% haircut is permanent.

`docs/reference/scripted-year-baseline.json` has no default/appeal scenario (nearest contract case is `futures_options_settlement` at `:95`), so neither branch is reference-proven.

**Finding (medium, source-verified):** no seed-1 paired reference asserts the haircut amount, blacklist marker, reputation hit and post-appeal state. Fix: add two scenarios to the reference-year generator differing only by the `appeal_contract_default` call, asserting `cashCents`, `receivableCents`, `defaults`, `blacklistedBuyers`, standing and `reputation.counterparties[buyer].score`.

Live-caller chain: `settleDueForwardContracts` (`:754`) vs `appeal_contract_default` (`market-channels.ts:141`). Source-verified, not runtime-probed.
