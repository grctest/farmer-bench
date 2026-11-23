# Stage 6 — Appeal gate

The persona expects `appeal_contract_default` to refuse to clear the marker until required evidence is present, and to restore cash/standing when cleared. **Neither is true.** The tool is exposed and mutates state, but it is a seeded 35% coin flip with no evidence parameter; it grants or denies without inspecting any marker or document, and it restores no cash and no reputation.

## What works

- The tool is registered: `appeal_contract_default` is order 79 in `marketChannelsToolEntries` (`src/farmbench/tools/registry/market-channels.ts:45-49`), which is spread into the canonical registry (`src/farmbench/tools/registry.ts:145`). It is phase `M/A/E` (`:52`), so an agent can call it during interactive phases.
- It validates a precondition and charges a real fee: it refuses a buyer that is not blacklisted (`market-channels.ts:59-68`) and requires `cashCents >= 25_000` (`:69-76`), then posts a balanced `marketing` debit / `cash` credit (`:92-108`), refreshing cash (`:134-137`).
- On a grant it removes the buyer from `blacklistedBuyers` (`:113-117`), raises `counterpartyStanding` by 10 clamped (`:109-112,148-151`) and emits an `APPEAL_GRANTED` notice (`:154-166`). On a denial it lowers standing by 5 (`:111`). These are genuine state changes an agent can read back via `get_market_standing` (`:184-203`).

## What is broken or missing for an AI agent

- **F-02 — there is no evidence gate.** The handler reads only `buyer`/`buyerId` from args (`:57`). The grant decision is `const draw = uniform(seed, 'events', day, rngPhaseCoordinate(..., 'contract_appeal', buyer), 0); const granted = draw < 0.35` (`:77-91`). No `evidence`, `marker`, `inspectorSignoff` or `weatherRecord` argument is read, and the fallback schema advertises only generic keys (`src/farmbench/tools/input-schema-fallbacks.json` → `tools.appeal_contract_default`: `action, animal_id, buyer, contract_id, crop_id, ...` — no evidence key). An agent cannot "appeal with the required marker evidence" because the concept does not exist on this tool. [[lat.md/tool-domains#Schema fallbacks]]
- **F-02 — an evidence gate exists elsewhere but is not used.** `forceMajeureClaimStatus` (`src/farmbench/engine/marketing-contracts.ts:1070-1095`) requires `inspectorSignoff || weatherRecord` and has a live caller (`src/farmbench/tools/registry/advanced-systems.ts:23,1176`). The appeal neither calls it nor any equivalent. [[lat.md/compliance-trade#Chain audit and verification]]
- **F-08 — clearing markers is vacuous.** The only marker-related work is `clearBuyerDefaultMarkers(...)` on a granted appeal when `applications.length > 0` (`:121-129`), but no production code ever wrote a `buyer_default:` marker (stage 4). The "slate is clean on both sides" comment (`:118-120`) is not true in a real run.
- **F-05 — no restoration of cash or reputation.** The handler never posts a reversing ledger entry for the $250 fee, never credits the haircut, and never touches `state.reputation` (`:130-167`). A granted appeal therefore leaves the priced reputation penalty in place (stage 5).
- **F-09** — with no runtime probe, the 35% outcome could not be observed for seed 1; the grant rule is source-verified only.

## How to fix

1. Add a typed `evidence` argument (e.g. `{ inspectorSignoff?: boolean, weatherRecord?: boolean, marker?: string }`) to `appeal_contract_default`, define the fallback schema entry, and require it — reuse `forceMajeureClaimStatus` (`marketing-contracts.ts:1070`) or a dedicated `appealEvidenceSatisfied` helper instead of a plain `draw < 0.35`.
2. On grant, also call `adjustedReputation` to restore the default score (stage 5) and, if the design intends restitution, reverse the haircut posting; on denial, leave the blacklist and standing reduced as today.
3. Remove or make real the `clearBuyerDefaultMarkers` branch (`:121-129`) once markers are written on default; add a test that a denied appeal leaves markers intact and a granted appeal removes them.

## Evidence

Source-verified: `market-channels.ts:45-49,52,57,59-91,92-108,109-129,130-177,184-203`; `registry.ts:145`; `marketing-contracts.ts:1070-1095`; `advanced-systems.ts:23,1176`; `input-schema-fallbacks.json` key `tools.appeal_contract_default`; `transaction-friction.ts:214-239`. [[lat.md/tool-catalog#Markets and logistics]]. Fixed-seed probe unavailable (one attempted `--seed 1` run aborted), see folder README.
