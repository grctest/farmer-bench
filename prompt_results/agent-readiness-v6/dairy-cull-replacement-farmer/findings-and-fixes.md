# Findings and fixes

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

All six findings are **source-verified** at current symbols. No runtime probe was performed, so none is labelled runtime-probed.

## F1 — Low — Dairy lactation premium prices the first dairy herd, not the receiving herd

**Current owner / evidence.** `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` line 3488 selects `targetHerd = state.livestock.find(h => h.speciesId === 'dairy_cow')` — the *first* dairy herd — and line 3517-3522 passes that herd's persisted state to `dairyReplacementValuation`. The bought head actually land on the herd chosen by `tools/livestock/registry-livestock-sales.ts#buyLivestock`: `existingIndex = findIndex(...)` (2071-2073, restock at 2153-2170) or a replacement/new-herd row (2090-2130). These coincide on the common single-herd public path (both pick the first dairy herd), but diverge when more than one dairy herd exists or a specific `replacesHerdId` path is used. The public `buy_livestock` schema does not advertise `replacesHerdId`, so the divergence is structural rather than a currently reachable money-mint.

**Impact (Low).** Potential mispricing of the lactation premium (cash and NAV move together via a balanced posting, so no value is minted); residual of the resolved DC-01 item.

**Exact fix.** In `registry-livestock.ts#buyLivestock`, resolve the same receiving herd the buy handler uses: have `buyLivestockFromSales` return the receiving `herdId`, or mirror its `existingIndex`/`replacesHerdId` resolution, then look up that herd and pass its persisted state to `dairyReplacementValuation`. Do not trust caller `lactating`/`lactationDay`.

**Positive regression scenario.** Two dairy herds exist; restock the second one; assert the lactation premium equals `dairyReplacementValuation(persistedStateOfSecondHerd).premiumCentsPerHead × head`.

**Negative regression scenario.** First dairy herd at lactation day 0, second at day 200; assert the premium is derived from the second herd (nonzero) and that a caller-supplied `lactating:true`/`lactationDay:200` for a first-ever herd is still stripped and echoed in `ignoredArgs`.

## F2 — Medium — Deadstock refusal advertises a tool that cannot clear the block

**Current owner / evidence.** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` line 134 maps `DEADSTOCK_NOT_SALEABLE` → `'manage_livestock action:depopulate'`. The gate blocks on persisted dead individuals (`livestock-sale-gate.ts:668-685`; requires `individual` detail, the default). `depopulateFollowup` (`tools/livestock/registry-livestock-followups.ts:598`) calls `removeHeadAndValue(herd, head, {status:'culled'})`, which removes *live* head and does not retire dead individual rows. The actual remedy is the paid `husbandry_task task=dispose` path in `tools/registry/animal-care.ts:772-789`, which filters out `animal.status/healthStatus === 'dead'`. The bad hint reaches the agent through `liveHeadSaleGateBlock` (`registry-livestock.ts:2665`), used by both `cull_livestock` and `manage_livestock action:sell`.

**Impact (Medium).** Material agent friction: a blocked agent follows the refusal, depopulates live head (losing productive animals and book value), and the sale still fails. No money is minted and the core loop still works via other outlets, so not Critical/High.

**Exact fix.** Change `livestock-sale-gate.ts:134` from
`.with('DEADSTOCK_NOT_SALEABLE', () => 'manage_livestock action:depopulate')`
to
`.with('DEADSTOCK_NOT_SALEABLE', () => 'husbandry_task task=dispose')`.
Update the cross-reference in `lat.md/livestock-systems.md` if it names the old hint (documentation only; not part of this audit's writes).

**Positive regression scenario.** Build a herd with one `status:'dead'` individual and positive live head; call `cull_livestock`. Assert `data.enablingTool === 'husbandry_task task=dispose'` and code `DEADSTOCK_NOT_SALEABLE`; then call `husbandry_task task=dispose`, assert dead rows retired and a subsequent cull succeeds with cash/posted sale.

**Negative regression scenario.** Same herd; call `manage_livestock action=depopulate` with a positive head count. Assert the deadstock gate still returns `DEADSTOCK_NOT_SALEABLE` after depopulation (i.e., depopulate is not misadvertised as the cure), and that depopulation itself did not lose book value unexpectedly.

## F3 — Low — `cull_livestock` has no pre-trade quote matching its settlement

**Current owner / evidence.** `tools/registry/animal-care.ts#cull_livestock` settles at `defaultCullPriceCentsPerHead × head × transport.payoutMultiplier` (lines 1068-1086). The only cull quote tool, `tools/registry/quotes.ts#get_cull_quote` (line 427), prices via `cullPriceCurve` from caller `avgWeightKg`/`cullClass`/`monthsLate` (lines 452-468) and returns `enablingTool:'cull_livestock'` (477). No read returns the cull_livestock payable. `livestock` is in `DRY_RUN_DOMAINS`, so `dry_run` exists but is a preview, not a quote.

**Impact (Low).** Localized observability drift: an agent cannot quote the outlet it will actually use; the advisory quote can differ from the cull receipt.

**Exact fix.** In `tools/registry/quotes.ts#get_cull_quote`, when a resolvable `herdId` is present, compute `priceCentsPerHead` through the same `defaultCullPriceCentsPerHead(herd) × transportWelfare(...).payoutMultiplier` path `cull_livestock` uses, and return it as `cullLivestockPayableCentsPerHead` alongside the existing advisory curve; echo caller class/timing in `ignoredArgs` (this also fixes F5). Alternatively, add a small read helper in `tools/livestock/registry-livestock.ts` that mirrors `cullQuoteForHerd` but calls `defaultCullPriceCentsPerHead`, and register it as phase `*`.

**Positive regression scenario.** For a known dairy herd, `get_cull_quote.cullLivestockPayableCentsPerHead` equals `cull_livestock.payoutCents / head` (before any gate) for the same state.

**Negative regression scenario.** For an unknown/missing herd, `get_cull_quote` still returns the legacy advisory curve and labels it `basis:'advisory-projected'`; it does not fabricate a payable.

## F4 — Low — Replacement pressure is advisory only (no production caller)

**Current owner / evidence.** `engine/livestock-genetics.ts#replacementTargetForHerd` (609) is called only by `tools/registry/foundation.ts:470` (`get_herd_status`) and `tools/livestock/registry-livestock-depth.ts:955` (`get_genetics`). No mutation path consumes `replacementDue`/`replacementTargetHead`. `lat.md/livestock-systems.md:17` explicitly labels `replacementRate`/`projectHerdStructure` advisory.

**Impact (Low).** A turnover agent must convert the published projection into its own cull/buy decision; the number never changes state. Documented behavior, but materially less than "pressure" implies.

**Exact fix.** Either (a) add a live consumer, e.g. have `buildObservation` raise a `REPLACEMENT_DUE` alert that names `buy_livestock`/`cull_livestock` when `replacementDue` is true (an observation-side actionability improvement, not an auto-cull), or (b) keep behavior and rename the published fields to `advisoryReplacementRate`/`advisoryReplacementTargetHead` with `basis:'advisory-projection'` so the read is honest. Do not auto-execute a cull from a rate.

**Positive regression scenario.** When `replacementDue` is true, `get_herd_status` exposes a disclosed alert with a registered enabling tool; or the renamed advisory field carries `settlementInput:false`.

**Negative regression scenario.** When head/cull rates are absent, the projection returns defaults and still writes nothing — assert no mutation, no ledger entry, no state hash change from the read.

## F5 — Low — Advisory `get_cull_quote` can upgrade a non-prime animal by caller label

**Current owner / evidence.** `tools/registry/quotes.ts#get_cull_quote` forwards caller `cullClass` (463) and `monthsLate` (467) into `cullPriceCurve`. `engine/livestock-ration.ts#cullPriceCurve` treats any unrecognized class as `prime` (1461-1468) and `monthsLate` only discounts (1477-1479). So a caller can quote a `spent_hen`/`lame_ewe` herd as `prime` with `monthsLate:0` and see a *higher* advisory price, contradicting the "caller labels can only worsen, never upgrade" rule applied by `cullQuoteForHerd`.

**Impact (Low).** Read-only advisory only; no settlement mints value. Misleading to a turnover agent estimating cull receipts.

**Exact fix.** In `get_cull_quote`, if a herd resolves by `herdId`, derive `cullClass`/`monthsLate` from `cullClassForHerd(herd)` and ignore caller values (add them to `ignoredArgs`). Accept caller `cullClass`/`monthsLate` only when no herd is resolvable, and return `basis:'advisory-projection'`.

**Positive regression scenario.** Quote a herd whose state yields `spent_hen` with caller `cullClass:'prime'`, `monthsLate:0`; assert the returned class is `spent_hen` and multiplier ≤ 0.25, and caller keys appear in `ignoredArgs`.

**Negative regression scenario.** Quote with no `herdId` and a caller class; assert the legacy curve still works (no crash) and the response is labelled advisory.

## F6 — Low — Two gate refusals omit the enabling-tool hint

**Current owner / evidence.** `tools/registry/markets.ts#send_to_processing` refusal data (1538-1564) and `tools/registry/animal-care.ts#process_livestock` refusal data (1291-1313) build `data` without `enablingTool`, even though `livestockSaleGate` returns it. `liveHeadSaleGateBlock` (`registry-livestock.ts:2665`) and `sellLivestockProduct` do include it. This is an outlet-parity gap in the "observable and recoverable" gate.

**Impact (Low).** The specific code still arrives, so an agent can recover by mapping the code, but the advertised next step is missing on two outlets.

**Exact fix.** Add `enablingTool: gate.enablingTool` to the `data` object at `markets.ts:1542` and `animal-care.ts:1296`.

**Positive regression scenario.** Force `STANDSTILL_BLOCK` on `send_to_processing` and `process_livestock`; assert each response carries `enablingTool` and that `enablingToolCoverageReport` resolves it as a registered tool.

**Negative regression scenario.** A `DEADSTOCK_NOT_SALEABLE` from these outlets carries the corrected F2 hint (`husbandry_task task=dispose`), not `depopulate`.

## Resolved since prior audit

These are **not** open and are not re-reported as findings; current source was checked.

- **DC-02 "no live caller" — RESOLVED.** Prior audit said `replacementTargetForHerd` had no live caller. Current `src/farmbench` has two live read callers: `tools/registry/foundation.ts:470` (`get_herd_status`) and `tools/livestock/registry-livestock-depth.ts:955` (`get_genetics`). Both are provider-visible reads that publish `replacementRate`/`replacementDue`. The residual concern (advisory only, no mutation caller) is downgraded to **F4 (Low)** above. Line numbers from the dated audit (`registry-livestock-depth.ts:719`, `foundation.ts:324`) were leads only; current owners are as cited.
- **DC-01 "caller lactation mints value" — NOT REPRODUCIBLE at the public facade.** Current `tools/livestock/registry-livestock.ts#buyLivestock`: for a first dairy herd (`targetHerd === undefined`), `stripCallerLactation` removes `lactating`/`lactationDay` before delegating (3499-3508); `tools/livestock/registry-livestock-sales.ts#buyLivestock` echoes supplied lactation keys in `ignoredArgs` on a restock (2074-2082). `engine/dairy-operations.ts#dairyReplacementValuation` (360) prices the premium from persisted `lactationDay`/`scc`/`mastitis`/`healthPct`, never from the caller claim, and returns `ignoredArgs` for caller keys. Residual coupling is **F1 (Low)**.
- **Still-open item confirmed at its current symbol owner:** F2's owner is `engine/livestock-sale-gate.ts#livestockSaleEnablingTool` line 134 (not the older aggregate file); F1's owner is `tools/livestock/registry-livestock.ts#buyLivestock`; F3's owner is `tools/registry/quotes.ts#get_cull_quote`; F4's owner is `engine/livestock-genetics.ts#replacementTargetForHerd` plus its two read callers.
