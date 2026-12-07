# Stage 5 — Profit and recurrence

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: seed-lot revenue settles through the specialty path rather than a grain default, survives a second seed year, and holds invariants.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | specialty sign/sample/settle tools; market channels | source-verified |
| Reachable | Yes | signed programme via `programmeIdForContract` (`src/farmbench/engine/specialty-contracts.ts:615`) | source-verified |
| Executed | Yes | `identityPreservedSettlementCents` (`specialty-contracts.ts:361`) and terms validation (line 1226) | source-verified |
| Effective | Partially | premium is per bushel on a grain lot; the seed SKU is not a distinct saleable product (SP-07) | source-verified |
| Observable/recoverable | Yes | failed-lot pricing and discount; contract cancellation trap published | source-verified |
| Settled/durable | Yes | `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync`, invariants | source-verified |
| Repeatable/economical | Not established | no runtime run executed; a second seed year was not probed | historical |

## Stage trace

- Tool/action: sign specialty contract → plant approved SKU → sample → settle.
- Handler: specialty contract entries; `markets-specialty.ts`.
- Engine mutation: lot spec, premium/discount settlement, buyer standing.
- Scheduler/Night: `runScheduler`.
- Persisted state/invariants: signed contracts (`assertCertifications`, `src/farmbench/engine/state/invariants-extra.ts`).
- Observation/alert: contract terms and traps.
- Ledger/NAV: premium credited as crop sales.

## Findings

- **SP-07 (Medium):** the seed SKU is not itself a product. `isApprovedSeedSku` normalizes `seed-corn_early` to `seed-corn` (`specialty-contracts.ts:606-612`) and the premium settles on a bushel grain lot; there is no `seed_*` output lot identity distinct from commercial grain. The persona's premise ("the seed SKU itself is the product") is therefore only represented as an input gate plus a bushel premium.

## Economic result

Technical support is partial; economic viability is **not established**. No 365-day seed-42 run was executed, and reference-year results do not speak to this persona.

**Result: not established (economic), partially functional (technical).**
