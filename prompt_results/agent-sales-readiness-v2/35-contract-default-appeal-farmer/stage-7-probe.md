# Stage 7 — Probe

Design intent: compare a default run with and without a successful appeal.

**Status: no runtime or paired reference probe executed. (source-verified)**

No dispatcher run was executed here (it would write artifacts outside the assigned folders) and no live model provider was invoked; no runtime cash delta is claimed.

Source-verified expected comparison:

- **Default without appeal:** `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:754`) posts `receivableCents × 0.5` into cash at `:776-811`, writes `buyer_default:<id>` at `:1286`, lowers standing/reputation at `:875-941`, and emits a write-off notice (`:916-927`). Cash stays at the haircut level.
- **Same default with appeal:** `appeal_contract_default` (`tools/registry/market-channels.ts:141`) charges 25,000c, clears marker/blacklist, restores standing/reputation (`:208-288`) and posts **no positive cash** — the haircut is permanent.

`docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios but no default/appeal case; the per-lens `35-contract-default-appeal-farmer` counterfactual records only a cash delta.

**Finding (medium, source-verified):** no seed-1 paired reference asserts haircut, marker, reputation hit and post-appeal state. Fix: add two scenarios differing only by the `appeal_contract_default` call, asserting `cashCents`, `receivableCents`, `defaults`, `blacklistedBuyers`, standing and `reputation.counterparties[buyer].score`.

Live chain: `settleDueForwardContracts` (`:754`) vs `appeal_contract_default` (`market-channels.ts:141`).
