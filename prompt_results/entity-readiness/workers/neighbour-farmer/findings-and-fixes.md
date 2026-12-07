# Neighbour-farmer findings

Ranked Critical / High / Medium / Low. No Critical findings were established from source.

## NF-01 — `npc-hansen` does not exist; NPC competition is a generic arena
- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** repository-wide search for `npc-hansen` returns nothing; `neighbour-hansen` is
  only in `src/farmbench/catalog/data/community/neighbours.json:5-14`. The NPC simulation is
  `src/farmbench/engine/competitor-arena.ts` (`createCompetitorArenaState:153`,
  `competitorArenaSummary:193`), driven by a competitor catalog.
- **Why it matters:** the persona and stages treat `npc-hansen` as a distinct simulated competitor
  with 640 acres, NAV 420000000¢, 3 crew, 6 machines and 35% contractor capacity, and require the
  neighbour and NPC to "never be conflated". No such entity exists, so any audit step that depends
  on Hansen-specific NPC behaviour is materially misleading; the actual NPC is anonymous and
  aggregate.
- **Fix:** either add an explicit named competitor definition `npc-hansen` to the competitor catalog
  (id, acres, NAV, crew, machines, contractor capacity, crops, behaviour) and expose it through
  `get_competitors`, or rewrite the docs to state that NPC competition is the generic arena and
  remove the Hansen-specific attributes.
- **Positive regression:** `get_competitors` returns a row with id `npc-hansen` and the documented
  attributes, distinct from `neighbour-hansen`.
- **Negative regression:** mutating `neighbour-hansen` standing never changes `npc-hansen` NAV.

## NF-02 — Neighbour standing is not in `COUNTERPARTY`
- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/reputation.ts:18-42` (no neighbour key);
  `src/farmbench/engine/community.ts:920` (`neighbourReputationKey` = `neighbour:<id>`).
- **Why it matters:** the premise says `COUNTERPARTY` includes the relevant neighbour keys. In fact
  neighbour standing is owned by `NeighbourState` and only mirrored into reputation under a
  `neighbour:<id>` key. An agent looking for a `COUNTERPARTY.hansen` entry finds none.
- **Fix:** document the mirror key, or add a neighbour-entry resolver to the `COUNTERPARTY` surface
  so reads and terms use one key.
- **Positive regression:** `get_reputation` for `neighbour:neighbour-hansen` returns the same score
  as `get_community`'s Hansen standing.
- **Negative regression:** setting an arbitrary `COUNTERPARTY` key cannot change Hansen standing.

## NF-03 — Stale symbol: `counterpartyKind` in `negotiation.ts`
- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** the real classifier is `counterpartyKindForNeighbour`
  (`src/farmbench/engine/community.ts:113`); `negotiation.ts` exports no `counterpartyKind`.
- **Why it matters:** documentation drift; following the old path finds nothing.
- **Fix:** update references to `counterpartyKindForNeighbour`.
- **Positive regression:** docs resolve to `community.ts:113`.
- **Negative regression:** no duplicate classifier is added to `negotiation.ts`.

## NF-04 — Equipment lend/borrow tools are named `share_equipment`/`return_equipment`
- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/community.ts:1137` and `:1267`.
- **Why it matters:** the prompt refers to generic lend/borrow tools; the real names matter to an agent.
- **Fix:** update docs to the actual tool names.
- **Positive regression:** tool catalog lists `share_equipment` and `return_equipment`.
- **Negative regression:** a borrow with no machine returns `UNKNOWN_MACHINE`.

## Verified, not defects
- `neighbour-hansen` attributes exactly match the premise (`neighbours.json:5-14`).
- `adjustNeighbourStanding`, `recordNeighbourComplaint`, `driftComplaintRisk` all exist with live
  callers (`community.ts:570,625,743`).
- `communityTermsMultiplier` is applied by the trade handler (`community.ts:150`).
- `waterSetbackGate` exists (`community.ts:704`).
