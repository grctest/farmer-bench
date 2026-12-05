# Findings and fixes — perennial orchard/vineyard farmer (17)

Source-verified unless labelled historical. Prior F17-01/F17-02 tracked at the end.

## F17-AUD-01 — Critical (money mint) — Strawberry establish→harvest→sell→remove cycle repeats for ~fruit-revenue profit per acre per cycle
- Evidence: `perennial-blocks.ts#establishBlock` creates structure resale = full establishment cost; `#harvestBlock` allows harvest at age 1 (strawberry B=1) any day with no harvest cost; `#sellPerennialFruitLot` pays lot value (~500–695k¢/ac after 50% provisional haircut); `#removeBlock` salvages current structure resale (~full cost same month). Sold lot is consumed and new block history is empty, so lot-id/`ALREADY_HARVESTED` guards reset after removal+re-establish. Owner-hours (9h/cycle when seam present) bound cycles/day, not minting per se; profit scales with acres.
- Fix (exact): in `#establishBlock`, set the block structure’s `resaleValueCents` to a published grubbing basis (e.g. new `PERENNIAL_GRUBBING_SALVAGE_PCT=10` — trees are not resalable equipment) while posting the full establishment cost to the ledger, so establishment is recognized as sunk cost in NAV/cash-salvage consistently; keep `#removeBlock` reading structure resale (single basis). Additionally in `#harvestBlock`, reject re-harvest of a field-year already harvested by a prior incarnation (persist a harvest marker in the removal history row from `#removeBlock` with real yieldPerAcre instead of 0). Regenerate NAV/golden expectations via sanctioned scripts (fix owner).
- Regression (+): strawberry establish(day1)→prune/thin in windows→harvest after thinEnd→sell→keep to day365: cash/NAV delta = fruit − care − sunk establishment, no removal refund. Apple establish→remove next year: salvage = grubbing value only, field released. (−): establish→harvest→sell→remove→re-establish→harvest same year now fails (harvest marker and/or establishment cash gate binds); uncared same-day cycle nets ≤ 0.

## F17-AUD-02 — High — Bearing ages exceed the 365-day horizon for apple/grape/peach/cherry (historical F17-01, still open)
- Evidence: `PERENNIAL_PROFILES` B = apple 4, grape 3, peach 3, cherry 5; `#harvestBlock` age gate; arithmetic in `07-profit-and-boundary.md`. Pre-commitment warnings exist (`get_perennial_profiles.noMonetizationPath`, `get_perennial_status.paybackBeyondHorizon`, `perennialPaybackAlerts`) but `establish_perennial_block` result returns only `costCents/navAssetId` — the agent is not told years-to-bearing at the moment of commitment, and the accepted `enforcePayback` arg key (`registry-types.ts`) is consumed by no perennial handler.
- Fix: in `tools/registry/perennial-blocks.ts#establish_perennial_block` invoke, include `yearsToBearing`, `paybackBeyondHorizon`, and `warning` (reuse status-tool computation) in both success and rejection data; either wire `enforcePayback:true` to refuse establishment when yearsToBearing>0 with `PRECONDITION_FAILED`, or remove the dead key from validation sets. Do **not** change bearing ages or the horizon (product decision, prompt §5).
- Regression (+): established strawberry result shows yearsToBearing 0, no warning. (−): apple establishment result warns 3 more years + paybackBeyondHorizon:true; with enforcePayback it is refused with state unchanged.

## F17-AUD-03 — High — `harvestBlock` has no harvest window, no labour cash cost, and no minimum establishment age (same-day harvest)
- Evidence: `#harvestBlock` L850-984 gates only on age≥B, not-yet-harvested, lot-id free. Alerts imply harvest belongs after `thinEndDay` (`perennialBlockAlerts` harvest alert condition `day > profile.thinEndDay`). Prune/thin charge per-acre cash; harvest charges none (owner hours only, and only if wellbeing seam present).
- Fix: in `#harvestBlock`, require `clock.day > profile.thinEndDay` (or a new per-profile `harvestStartDay`) and `clock.day − establishedDay ≥ MIN_BLOCK_HARVEST_DAYS` for B=1 crops; add `harvestCostCentsPerAcre` to `PERENNIAL_PROFILES` and post it (cash gate `INSUFFICIENT_FUNDS`) in the harvest mutation.
- Regression (+): strawberry established day 1, harvest day 151+ after care → lot created, cost posted once. (−): establish+harvest same day → `PRECONDITION_FAILED/NOT_IN_HARVEST_WINDOW`, no lot, no yield history entry.

## F17-AUD-04 — Medium — Two payback bases and monthly wear erode a maturing block’s NAV basis
- Evidence: `get_perennial_status` computes realizable − **worn salvage**; `observe-alerts.ts#perennialPaybackAlerts` compares realizable vs **full establishment** — a block can be flagged in observation but not status (or vice versa). Monthly `structuresWearNight` (−0.5 condition) writes the block structure down ~6%/yr while the stand is *gaining* productive value; removal salvage follows the worn figure.
- Fix: extract one helper (e.g. `perennial-blocks.ts#perennialPayback(state, field)`) used by both the status tool and `#perennialPaybackAlerts`, with a single named basis; exempt `PERENNIAL-` structures from monthly wear in `structuresWearNight` (or wear trees on a stand-life schedule keyed to bearing age).
- Regression (+): identical paybackBeyondHorizon from status tool and observation for the same block on the same day. (−): apple block aged 12 months shows no wear-driven NAV decay absent frost/disease stamps.

## F17-AUD-05 — Medium — Advisory yield entries share the 4-entry history slice and can evict real harvest records; duplicate semantics mismatch description
- Evidence: `#recordBlockYield` appends advisory or real entries then `.slice(-MAX_BLOCK_YIELD_HISTORY)` over the mixed list; `#perennialBlockFactor` filters advisory for the mean but history length is what survives. Registry description: “Duplicate-year and invalid scores are ignored” — invalid scores are now rejected `PRECONDITION_FAILED` (F17-02 fix) and duplicate advisory years also return `PRECONDITION_FAILED` (state-identity check in registry invoke).
- Fix: store advisory observations in a separate bounded list (or slice real and advisory subsequences independently) in `#recordBlockYield`; align registry description/code: invalid → `PRECONDITION_FAILED` (documented), duplicate advisory → `OK` no-op with `duplicate:true` (or document rejection).
- Regression (+): two years of real harvests, then 4 advisory records → biennial factor still sees both real entries. (−): advisory score 1.5 → `PRECONDITION_FAILED`, history unchanged; duplicate advisory same year → documented no-op/rejection, history unchanged.

## F17-AUD-06 — Low — Status alerts count-only; warning text mislabels its basis
- Evidence: `get_perennial_status` returns `alerts: perennialBlockAlerts(state).length`; warning string says “realizable value minus establishment cost” while the number is realizable − salvage.
- Fix: return the alerts array (bounded) from `perennial-blocks.ts#get_perennial_status`; correct warning wording to the basis actually computed (or compute vs establishment per F17-AUD-04 unification).
- Regression (+): status response includes overdue prune/thin ids + windows. (−): clean block returns empty alerts and no warning.

## F17-AUD-07 — Low — Schema parity drift on fallback-schema perennial tools
- Evidence: only establish/thin declare schemas; prune/harvest/sell/record/remove/status rely on the union fallback (`registry.ts#fallbackInputSchema`) with no `REQUIRED_TOOL_ARGS` entries (except establish/thin), so empty calls reach handlers as domain errors (`UNKNOWN_FIELD`) rather than boundary validation. Registry `careWindowData` duplicates engine `inWindow`. `enforcePayback` accepted key is dead (F17-AUD-02).
- Fix: declare per-tool inputSchemas (or REQUIRED_TOOL_ARGS groups: prune/harvest/remove/record → field anyOf; sell → lot anyOf; record → yieldScore) in `perennial-blocks.ts#perennialBlockToolEntries` + `registry.ts#REQUIRED_TOOL_ARGS`; delete the duplicated window logic by importing engine `inWindow` (export it).
- Regression (+): complete calls unchanged. (−): `prune_perennial_block {}` → boundary `VALIDATION_ERROR` naming `/fieldId`, handler untouched.

## F17-AUD-08 — Medium — No block↔structure invariant; establishment does not guard duplicate structure id or field tenure
- Evidence: `#establishBlock` appends structure `PERENNIAL-<field>` unconditionally (after block-undefined check); `invariants-extra.ts#assertExpansionState` validates block shape only; no tenure check on the field/parcel in `#establishBlock`.
- Fix: in `#establishBlock`, reject if a structure with `blockStructureId(fieldId)` already exists (`PRECONDITION_FAILED`); in `#assertExpansionState`, assert exactly one such structure per block field and none for block-less fields (allowing explicit legacy absence only if grandfathered in the check); add the field’s parcel-tenure check used by other land commitments.
- Regression (+): normal establish→status→remove leaves zero `PERENNIAL-` structures. (−): seeded duplicate/orphan `PERENNIAL-` structure fails invariant tick with a named TypeError instead of double-counting NAV.

## Historical IDs
- F17-01 = F17-AUD-02 (still open, High).
- F17-02 = fixed at tool boundary (source-verified); residual history hygiene = F17-AUD-05.
