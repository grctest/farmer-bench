# Stage 4 — Disposal path

Question: can the agent actually dispose of deadstock, and does that action settle any cash or cost?

## What works

- **source-verified** Disposal is recorded as a `dispose` care task: through `animal_care` (`src/farmbench/tools/registry/animal-care.ts:655-690`, `:1678`), the livestock follow-ups (`registry-livestock-followups.ts:1350` feed-safety disposal), or the predation handler (`src/farmbench/tools/registry/predation.ts:98`).
- **source-verified** A completed dispose task pairs against death ordinals and clears the clock (`pairedDisposalClear` in `staleDisposalClock`), ending compounding.
- **source-verified** A transport-mortality sale auto-records a dispose care task (`registry-livestock.ts:3000`), so animals that die en route are not left compounding.
- **source-verified** Feed-safety disposal of a contaminated lot posts an inventory/feed ledger entry (`registry-livestock-followups.ts:1350-1390`).

## What is broken

- **source-verified** Dead-animal disposal itself is free: no rendering/incineration cost is posted for the carcass, unlike the compounding charge for failing to do it.
- **source-verified** Disposal is spread over three different tools with different semantics (`dispose` care task vs feed-safety lot removal), so an agent can file the wrong one and still leave the death outstanding.

Fix: add one `dispose_deadstock` action with a priced disposal cost and per-death ids, and make the feed-safety lot path distinct in naming.
