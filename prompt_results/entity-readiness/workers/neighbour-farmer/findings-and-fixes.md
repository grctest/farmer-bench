# Neighbour-farmer findings

Ranked Critical / High / Medium / Low. No Critical findings were established from source.

## [INVALIDATED] NF-01 — `npc-hansen` does not exist; NPC competition is a generic arena
**Invalidated (enhancement pass):** `npc-hansen` now exists as a first-class competitor in `src/farmbench/catalog/data/competitors/competitors.json:5-17` (640 acres, `starting_nav_cents: 420000000`, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor capacity, `conservative`) and is materialized per competitor by `src/farmbench/engine/competitor-arena.ts:57-101`; `src/farmbench/engine/negotiation.ts:39` classifies `npc-` ids as `npc_farm`. Fix disposition: already implemented; the positive regression is covered by `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts:238` ("a default run contains npc-hansen with catalog values").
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

## NF-02 (Medium -> Low) — Neighbour standing is not in `COUNTERPARTY`
- **Severity:** Low (was Medium)
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/reputation.ts:18-42` (no neighbour key);
  `src/farmbench/engine/community.ts:920` (`neighbourReputationKey` = `neighbour:<id>`).
- **Why it matters:** the premise says `COUNTERPARTY` includes the relevant neighbour keys. In fact
  neighbour standing is owned by `NeighbourState` and only mirrored into reputation under a
  `neighbour:<id>` key. An agent looking for a `COUNTERPARTY.hansen` entry finds none.
- **Re-verified (enhancement pass):** the missing `COUNTERPARTY` entry is still true
  (`src/farmbench/engine/reputation.ts:18-42`), but the practical impact is smaller than stated:
  every neighbour's `neighbour:<id>` reputation record is pre-seeded at opening
  (`src/farmbench/engine/scenario.ts:806-810`), and `get_reputation('neighbour:neighbour-hansen')`
  resolves through the neighbour branch and returns that neighbour's standing
  (`src/farmbench/tools/registry/community.ts:421-447`). No reader or price path is blocked; the
  residue is documentation drift, hence Low.
- **Fix:** document the mirror key, or add a neighbour-entry resolver to the `COUNTERPARTY` surface
  so reads and terms use one key.
- **Positive regression:** `get_reputation` for `neighbour:neighbour-hansen` returns the same score
  as `get_community`'s Hansen standing.
- **Negative regression:** setting an arbitrary `COUNTERPARTY` key cannot change Hansen standing.

## [INVALIDATED] NF-03 — Stale symbol: `counterpartyKind` in `negotiation.ts`
**Invalidated (enhancement pass):** `counterpartyKind` is exported by `src/farmbench/engine/negotiation.ts:31-66` and is the classifier lat.md names at `lat.md/community-welfare.md:47`; `counterpartyKindForNeighbour` (`src/farmbench/engine/community.ts:113-119`) is a different classifier (donation-counterparty class), not its replacement. Fix disposition: wrong target - no doc reference needs changing.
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
- **Re-verified:** `src/farmbench/tools/registry/community.ts:1137`, `:1267` (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) Complaint paths outside the tool layer never mirror `neighbour:<id>`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/community.ts#recordNeighbourComplaint` (`:625-642`);
  callers `:1149-1152` (security alarm), `:1294-1297` (wildlife crop damage), `:1408-1411` and
  `:1442-1447` (Night event/causal), `:879-882` (drift); `src/farmbench/engine/bees.ts:1801-1811`;
  `src/farmbench/engine/livestock-husbandry.ts:1732-1736`. Mirror writer:
  `src/farmbench/tools/registry/community.ts#mirrorNeighbourStanding` (`:157-169`).
- **Why it matters:** a drift, trespass, crop-damage or pollinator complaint lowers
  `neighbours[].standing` but leaves `reputation.counterparties['neighbour:neighbour-hansen']`
  at its seeded value. `get_reputation` without an id and the observation `reputation` list read
  the graph (`src/farmbench/engine/observe-views.ts:3699-3708`), while `get_community` and NAV read
  the row (`src/farmbench/engine/scoring.ts:424-447`); the agent sees two different standings.
  `respond_to_complaint` then adds +restored to the graph (`src/farmbench/tools/registry/community.ts:1783-1796`),
  which can push the graph above the row instead of reconciling it.
- **Fix:** mirror the delta inside `recordNeighbourComplaint` (single choke point), make
  `respond_to_complaint` reconcile graph to row, and add an invariant that neighbour graph records
  equal the row. Same root cause as neighbour-creek NC-01 and neighbour-town NT-01 - fix once.
- **Positive regression:** file one trespass complaint (the closest farm/town target is Hansen at
  0.8 km, `community.ts:974-981`); both stores fall by the same delta.
- **Negative regression:** an unknown-neighbour complaint leaves both stores unchanged.

## NEW-02 (Medium) Equipment sharing mints standing at lend time and the return obligation is unenforced

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/community.ts#share_equipment` (`:1137-1261`;
  standing credit `:1240-1245`, reason `'shared equipment returned'`); `#return_equipment`
  (`:1267-1340`, no standing and no due-day check); loan records `communityEquipmentLoans`
  (`:1164`, `:1236`, `:1328`) with no Night/scheduler consumer (grep finds only these two handlers
  and `src/farmbench/engine/state/invariants-community.ts:180-187`).
- **Why it matters:** every lend/borrow credits the neighbour +5 standing immediately, before any
  return, and returning credits nothing and cannot be overdue. A player can lend/return the same
  machine repeatedly to farm standing to the 100 cap (standing prices NAV at 400 cents/point and
  trade multipliers at 0.95-1.05). The loan's `dueDay`/`yearIndex` are recorded but never acted on,
  so the "return obligation" failure mode named in the prompt has no consequence.
- **Fix:** credit standing on a successful *return*, not at lend; add an overdue sweep in the Night
  pass that applies a bounded standing debit (or blocks further sharing) when `dueDay` passes, and
  clear/flag the machine; keep the +5 bounded once per loan. Cross-report: neighbour-creek NC-04
  notes the same handler accepts water bodies; fix once here.
- **Positive regression:** lend then return: standing moves only on return; an overdue loan lowers
  standing and is visible in `get_community`.
- **Negative regression:** a lend/return cycle at standing 100 cannot exceed 100, and a returned
  loan can never be returned twice (`UNKNOWN_LOAN`).

## Verified, not defects
- `neighbour-hansen` attributes exactly match the premise (`neighbours.json:5-14`).
- `adjustNeighbourStanding`, `recordNeighbourComplaint`, `driftComplaintRisk` all exist with live
  callers (`community.ts:570,625,743`).
- `communityTermsMultiplier` is applied by the trade handler (`community.ts:150`).
- `waterSetbackGate` exists (`community.ts:704`).

## Enhancement pass summary

| ID | Disposition |
|---|---|
| NF-01 | Invalidated - `npc-hansen` exists in the competitor catalog; fix already implemented |
| NF-02 | Corrected - Medium -> Low; record is pre-seeded and resolvable by prefix |
| NF-03 | Invalidated - `counterpartyKind` exists in `negotiation.ts:31` |
| NF-04 | Confirmed - re-verified at `:1137`/`:1267` |
| NEW-01 | New - complaint paths do not mirror the neighbour reputation graph |
| NEW-02 | New - equipment share mints standing at lend; return obligation unenforced |

Counts across the 4 original findings: confirmed 1, corrected 1, invalidated 2, new 2. Evidence classes: source-verified for all material claims; committed-artifact only for the npc-hansen unit test reference; runtime-probed 0; historical 0. Runtime not re-probed.
