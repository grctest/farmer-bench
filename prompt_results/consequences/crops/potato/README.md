# Consequence audit — potato

Audit of what happens after potatoes are planted outside their window, left
unharvested through late blight and frost, bruised by rough digger handling,
cured or stored badly, or rejected by the specialty/contract buyer.

Re-derived from the current `src/` and `lat.md/` tree on **2026-12-29** for
`prompts/consequences/crops/12-potato.md`. Every claim below was re-read from
current source first; prior `prompt_results/` were treated as historical leads
only and cannot prove current reachability or behaviour. No `prior/` or
`probes/` directory exists in this folder.

## Run identity and method

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2, 3) |
| Ruleset | `standard` |
| Opening scenario | default 365-day farm (730-day for rotation/pathogen and year-boundary claims) |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730-day for rotation/pathogen/year-boundary) |
| Realism seam | `realism_v1` for zone/weather seams |

Evidence classes used in every document:

- **source-verified** — symbol, branch and caller chain read in the current tree.
- **committed-artifact** — persisted catalog data / schemas read from the repo.
- **runtime-probed** — not used in this pass (no dispatcher probe was authorized or run).
- **historical** — prior `prompt_results/` only; not proof.

Runtime behaviour **was not re-probed**: no tests, lint, typecheck, `lat check`,
full checks, live providers or fixed-seed dispatcher probe were run. All
conclusions are source-derived or catalog-derived; a source-derived calculation
can prove a timing/impossibility gap but cannot prove that a fixed-seed
dispatcher call succeeds end-to-end.

## Overall verdict

**Partially functional.**

- **Technical support — substantively implemented, with concrete gaps.**
  Potato identity (`CROP_IDS`, `potato.json`, `SPECIALTY_CROP_IDS`,
  `seedPopulationForCrop`), the Mar 25–May 5 planting window / Apr 5–25 optimum
  with the 7.2 °C seedbed gate, day-140 final-planting void, calibrated late
  slope, crusting/replant triggers, frost kill, late-blight pressure and timing
  grade, cure/storability outcome, nightly root decay, cellar rot share, root
  holding window, grade discounts, outlet refusal matrix, storage/re-cure
  plumbing, ledger and NAV hooks all resolve in current source and have live
  callers. Crop-scoped `potato_planter_4row` / `potato_harvester_2row` are
  enforced through `headerCoversCrop` / `harvestImplementCoversCrop` where a
  scoped machine is bound.
- **Economic result — source-derived only; not re-probed.** The per-cwt cash
  chain is reconstructable from the catalog 1,200 ¢/cwt base and the grade /
  contract / storage factors, but no fixed-seed economic outcome was observed.
  The 0.8x `CONTRACT_FALLBACK_FACTOR` applies to a potato lot without an open
  forward contract, and a potato lot without a signed forward contract is
  refused `NO_CONTRACT` at `sell_spot` (`CONTRACT_SALE_STRICT_CROPS`).
- **Material gaps** (see [findings-and-fixes.md](findings-and-fixes.md)):
  unharvested potato leaves no year-boundary history marker and no plow
  obligation (F1); the washing/grading post-harvest line can launder a
  blighted/sample potato to grade `A` (F2); the generic-digger bruise overlay
  is unreachable (F3); a signed `ware_potato` specialty contract does not clear
  the 0.8x harvest contract fallback (F4); the cure window is descriptive
  rather than an actionable process (F5); root lots take no shared-cellar
  mixing spoilage (F6); the outlet refusal matrix runs only on specialty
  settlement (F7); potato's catalog harvest window is never enforced (F8); a
  pre-frost forecast alert is not pushed (F9); the contract-fallback alert
  points at the forward-contract tool for the specialty programme (F10).

## Gate verdict summary

| Gate | Verdict | Headline |
|---|---|---|
| 1 Triggerable and reachable | Partially functional | Planting, spray, harvest, storage and sale reach the modelled paths; digger-bruise and cure-skip are not reachable as distinct actions. |
| 2 Immediate and stateful | Partially functional | Stand, blight pressure, grade, storability, cellar rot and live bruise persist; the digger/stone bruise stamp is not applied. |
| 3 Progressive and bounded | Partially functional | Blight, frost, cellar and storage decay are bounded and monotone; unharvested carry-over and root mixing do not progress. |
| 4 Propagating | Partially functional | Blight/solanaceous pressure reaches the field and harvest lot; unharvested history and shared cellar mixing do not propagate. |
| 5 Persistent | Partially functional | Stand, storage quality, plow flag, history and receivables survive tick/year boundaries; unharvested potato leaves no history marker. |
| 6 Observable and actionable | Partially functional | Spray-window, handling-risk, plow, clamp-overrun, root-holding, contract-fallback alerts and the field cure forecast exist; no pushed pre-frost or harvest-window alert for potato. |
| 7 Recoverable at real cost | Partially functional | Replant, paid clamp protection, grading, termination and cull/refusal exits exist; no distinct cure action and grading can over-restore value. |
| 8 Valued and refused correctly | Partially functional | Grade/storability flow into `settledLotPriceCents` everywhere; outlet refusal matrix runs only on specialty settlement; post-harvest grading can upgrade a sample lot. |
| 9 Settled and durable | Fully functional (source) | Ledger postings, once-keyed disposal/settlement, NAV and invariants exist on the live paths; no double-post path found in source. |
| 10 Repeatable and economical | Partially functional | Mandatory next-season plow is enforced at planting for a harvested potato; an unharvested potato creates neither the plow flag nor the history marker. |

Separate technical-support and economic results:

- **Technical support:** all 25 prompt anchors resolve in the current tree; the
  live potato chain is wired through `crop-completion-harvest`, `crop-quality`,
  `agronomy`, `storage` and `markets-specialty`.
- **Economic result:** not measured. Source-level factors are bounded, but no
  fixed-seed NAV or cash delta was recorded.

## Coverage caveats

- No runtime probe, test, lint, typecheck, `lat check`, full check or provider
  call was run. Every conclusion is source- or catalog-derived.
- Dynamic ids (`fieldId`, `lotId`, `machineId`) are read from persisted state;
  no id is invented here.
- Catalog `equipmentId` (`potato_planter_4row`, `potato_harvester_2row`) is
  distinguished from the dynamic `machineId` instance.
- Blight, bruise, cure, cellar and outlet magnitudes are provisional engine
  values (catalog `provenance.confidence: low` for most potato fields); they are
  reported as implemented, not as calibrated agronomy.
- `prompt_results/entity-readiness/crops/potato/` and
  `prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/`
  are historical and were not used as proof.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
