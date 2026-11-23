# Findings and fixes — cull-cow-sale farmer

Severity-ranked findings from a source-verified audit of the no-counterparty cull-sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; unlike the suspected dead seam, all four engine helpers have live production callers inside `sellLivestock`. Findings are grounded in file/symbol pairs with their live-caller chains, in real fixed-seed (`--seed 1`) dispatcher probe results, and in the committed `docs/reference/scripted-year-baseline.json`. No live model provider was used. The brief's predicted EIO failure was **not** reproduced in this run, so probe outcomes are reported as observed (see F-10). Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Provider-facing `manage_livestock` schema hides `cullClass`/`monthsLate` and the `cull_advice` action, so the timing curve is not agent-reachable. | 1, 2, 3, 6 |
| F-02 | **High** | `sellLivestock` removes head but never the sold animals' `valueCents`; NAV double-counts every cull (probe-confirmed). | 7, 8 |
| F-03 | Medium-High | No cull price, eligibility, condition score or cull alert in `buildObservation`; the only price-aware read tool requires a caller-supplied price. | 1, 2 |
| F-04 | Medium-High | Cull class and months-late are caller-asserted with no state-derived check; `prime` is a silent full-price default. | 2, 3 |
| F-05 | Medium | Transport mortality is reported but not removed from the herd; two shrink numbers; poor welfare never moves buyer standing. | 5 |
| F-06 | Medium | Standstill gate is blocking but half-wired (`gateContext` omitted) and invisible in `get_observation` before the sale. | 4 |
| F-07 | Medium | No fixed-seed year or driver exercises a cull sale; no cull counterfactual; validity prose contradicts the committed artifact. | 8 |
| F-08 | Info (works) | Engine cull quote, curve, real gates, transport payout, balanced ledger posting and caller-price rejection all live and probe-verified. | 3, 4, 5, 6, 7 |
| F-09 | Low | Gate rejections carry no `enablingTool`/`retryAfterDays`, so an agent cannot act on the reason without guessing. | 4, 6 |
| F-10 | Info | Fixed-seed probe availability: EIO predicted by brief not reproduced; CLI and four dispatcher probes ran and are recorded as observed. | all |

---

## F-01 — High — provider schema hides the cull curve inputs

- **Evidence:** `manage_livestock` has no hand-written schema (`src/farmbench/tools/livestock/livestock.ts:8-21`), so `TOOL_REGISTRY` builds a closed `fallbackInputSchema` with `additionalProperties:false` (`src/farmbench/tools/registry.ts:234-247,368-405`) and `exportToolSchemas()` publishes it to providers (`:562-600`; `src/farmbench/providers/prompt.ts:476-489`). A probe of `exportToolSchemas()` returned `head:true`, `transportCondition:true`, `hours:true`, but `cullClass:false`, `monthsLate:false`, `priceCentsPerHead:false`, `basePriceCentsPerHead:false`. Dispatch validation instead uses the broad `validationSchemaFor` (`registry.ts:214-231,390`, applied at `src/farmbench/runner/tool-validation.ts:54-63`), which is why inline seed-1 probes *could* pass `cullClass:'spent_hen'` and `monthsLate:1` and obtain a 0.238× quote. The prompt cheat-sheet lists only `['action','herd_id']` (`providers/prompt.ts:128`) and `cull_advice` is absent from the action description (`livestock.ts:16-20`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a provider that fills only advertised arguments always sells at the default `prime` schedule (`registry-livestock.ts:1227-1240`); the entire "cull on time beats late" mechanic is unreachable through the public tool surface even though it is live internally. Conversely, hand-written callers can bypass the published schema, creating a two-class tool surface.
- **Fix:** add `cullClass`, `monthsLate`, `head`, `priceCentsPerHead` and `priceCentsPerKg` to the generated `manage_livestock` schema (or give it a hand-written typed schema), add `cull_advice` to the description and cheat-sheet, and add a test that a schema-conformant tool call can produce a non-prime cull multiplier.

## F-02 — High — sold head's book value stays in NAV

- **Evidence:** `sellLivestock` writes `const soldHerd = { ...herd, head: herd.head - head }` (`src/farmbench/tools/livestock/registry-livestock.ts:1402`) with no `valueCents` change, while `scoreFarmRun` sums `herd.valueCents` raw into NAV (`src/farmbench/engine/scoring.ts:596,347-350`; also `src/farmbench/engine/zone-observability.ts:302,393`). The parallel correct implementations are `removeHead` (`src/farmbench/tools/registry/animal-care.ts:104-152`, decrement at `:140`) and the auction path (`src/farmbench/tools/livestock/registry-livestock-depth.ts:357-361`). **Probe (seed 1):** starter H-001 layers, `valueCents:48000` before and after selling 5 of 60 head, `cashCents 10000000 → 10000148`; a second probe `10000000 → 10000433` with poor transport, value still 48000.
- **Effect:** each cull adds the sale cash to NAV without removing the asset's book value, so the agent's score overstates profit by roughly the sold animals' book value per head. The same seam already drifts in the nightly tick (`src/farmbench/engine/livestock-tick.ts:231,1065,1080`; probe: `head:0`, `valueCents:6000000` after a feed-shortage week).
- **Fix:** compute `unitValue = round(herd.valueCents / max(1,herd.head))` and `valueRemoved = min(herd.valueCents, unitValue * head)` in `sellLivestock`, write `valueCents: max(0, herd.valueCents - valueRemoved)` at `:1402`, echo `herdValueRemovedCents` in the ticket, and factor one shared `decrementHerdHead` helper used by the sale, animal-care cull, auction and nightly tick. Add a seed-1 assertion `ΔNAV == netRevenueCents - valueRemoved - fines`.

## F-03 — Medium-High — cull economics never reach the observation surface

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:267-299`) and its builder (`:1280-1301`) expose `head`, `avgWeightKg`, `healthPct` but no `conditionScore`, `cullEligible`, `cullClass`, `standstill` or cull price; the ~30 alert sources in `buildObservation` (`:1678-1714`) contain no cull alert; the only opportunity is the generic `herd → manage_livestock` item (`src/farmbench/engine/profit-opportunities.ts:133-136`). `cullAdviceFollowup` prices now-vs-late (`src/farmbench/tools/livestock/registry-livestock-followups.ts:993-1033`) but requires caller `basePriceCentsPerHead` (`:1002-1008`) and is registered only as `cull_advice` (`:1064`), unadvertised (`livestock.ts:16-20`). [[lat.md/tools#Observations]]
- **Effect:** the agent cannot see a cull price or a cull suggestion before calling the sale, and cannot ask for a quote without already knowing it. Condition scores also disagree: `get_herd_status` derives 4.67 from health (`src/farmbench/tools/registry/foundation.ts:225-227`) while the price handler uses the default `3` when `herd.conditionScore` is absent (`livestock-breeding.ts:150-154`).
- **Fix:** extend `HerdObservation` with state-derived `conditionScore`, `cullPriceCentsPerHead`, `cullClass`, `cullEligible`, `standstillDays`; add a `cullingAlerts()` source with `enablingTool:'manage_livestock'`; make `cullAdviceFollowup` derive its base price from `defaultCullPriceCentsPerHead` and list `cull_advice` in the public description.

## F-04 — Medium-High — cull class and timing are caller-asserted, not state-derived

- **Evidence:** `CullClass` values exist only in `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1083-1124`); a grep of `src/farmbench/engine/**` finds no helper that inspects breeding/age/lactation to classify an open cow, spent hen or lame ewe. `sellLivestock` reads `cullClass` and `monthsLate` straight from input (`src/farmbench/tools/livestock/registry-livestock.ts:1227-1228`) with no cross-check; the only validation is the string union inside the curve (`:1100-1105`) and `max(0,floor())` on months late (`:1112`).
- **Effect:** any caller can claim `prime` and take the full schedule regardless of the animal's actual state, or mis-claim a discounted class and silently cut its own revenue. The agent has no state-derived reason to cull now versus later, so the timing economics are a number it can set but not justify.
- **Fix:** add `cullClassForHerd(herd, state)` in `src/farmbench/engine/livestock-breeding.ts` with published thresholds, call it from `buildObservation` and `sellLivestock`, return `classSource:'state'|'agent-override'` in the settlement ticket, and reject or flag overrides inconsistent with herd state.

## F-05 — Medium — transport mortality is notice-only; shrink and standing are inconsistent

- **Evidence:** `transportWelfare` computes `mortalityHead` (`src/farmbench/engine/livestock-welfare.ts:254-299`, `:295`) and `sellLivestock` echoes it (`registry-livestock.ts:1442`) but subtracts only the sold head at `:1402` and records only a sale movement at `:1403-1413`. `shrinkCents` uses caller `shrinkPct` (`:1242,1368`) while the transport model's 11% appears only as `transportShrinkPct` (`:1441`). Poor transport calls `recordWelfareViolation` (`:1378-1380` → `compliance.ts:783-817`, fine table `:721,740`, nightly lottery `src/farmbench/engine/finance/compliance-night.ts:18-123`), but `sellLivestock` never calls `recordSaleReputation` (contrast `src/farmbench/tools/registry/markets.ts:539`). **Probe (seed 1):** poor/12h → `transportScore:20`, `transportMortalityHead:1`, `netRevenueCents:433`, head 60→55, violations 0→1, reputation unchanged.
- **Effect:** one reported death never leaves the herd, the ticket shows two different shrink figures, and a welfare failure cannot degrade processor/elevator terms on a no-counterparty cull. [[lat.md/community-welfare#Counterparty reputation]]
- **Fix:** apply `mortalityHead` to `herd.head`/`valueCents` with a mortality movement; use one reconciled shrink figure; call `adjustReputation(state, COUNTERPARTY.processor, negative, 'poor cull transport')` alongside the compliance violation; add a seed-1 regression asserting all three effects.

## F-06 — Medium — standstill gate is real but half-wired and not pre-observable

- **Evidence:** arrival standstill (`src/farmbench/engine/livestock-husbandry.ts:887,902-941`) is called directly at `registry-livestock.ts:1265-1279`; quarantine and withdrawal at `:1280-1302`; `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1207-1362`) at `:1303-1316`. `saleGateForHerd`'s own standstill branch needs optional `gateContext.movements/clockOrdinal` (`:1247-1264`), which `sellLivestock` does not pass. `HerdObservation` (`observe.ts:267-299`) has no standstill field; only `get_herd_status` publishes it (`foundation.ts:244`). **Probe (seed 1):** buying 4 dairy cows then selling day 1 → `STANDSTILL_BLOCK`, `daysRemaining:6`, cash/herd unchanged; starter H-001 sells day 1.
- **Effect:** the gate does block (not advisory), but the "unified" gate has two divergent call shapes and the agent learns about the block only through a failed mutation — it cannot plan around the six-day window from `get_observation`.
- **Fix:** pass `gateContext` from `sellLivestock` and delete the duplicated standalone check; add `standstill`/`withdrawal` views to `HerdObservation`; list `standstill_status` in the tool description.

## F-07 — Medium — no fixed-seed cull-sale year or counterfactual

- **Evidence:** `runLifecycleDriver('scripted_farm_year')` invokes `manage_livestock` only for feed/water/collect (`src/farmbench/runner/scripted.ts:378,398,418`) and sells crop lots and eggs (`:604-630`). `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 profitCents 240167 / 1400425 / 1761889, all `profitable:true`, but zero cull calls; [[lat.md/validity-evidence#Baselines]] still claims all seeds unprofitable. No cull calibration band exists (`src/farmbench/validity/calibration.ts`, [[lat.md/validity#Calibration and performance]]).
- **Effect:** there is no season-scale evidence that cull-to-cash transmission works, no cull score band for an agent to target, and stale prose can mislead readers about profitability. F-02 would also corrupt any naive cull counterfactual.
- **Fix:** add a `cull_response` driver/counterfactual that waits out standstill and sells a state-derived cull, assert `ΔNAV == cash − bookValueRemoved − fines` after F-02, publish the band, and reconcile the validity doc with the artifact.

## F-08 — Info (verified working, no fix required)

- **Evidence:** `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:136-155`) → `cullValueCents` (`:78-98`) is called from `sellLivestock` (`registry-livestock.ts:1217-1225`) and the animal-care cull (`src/farmbench/tools/registry/animal-care.ts:721-729`); `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1090-1124`) at `registry-livestock.ts:1232-1240`; `saleGateForHerd` at `:1303-1316` (plus `:696`, `animal-care.ts:660,859`, `markets.ts:1414`); `transportWelfare` at `:1362-1367` (plus `animal-care.ts:700`, `registry-livestock-depth.ts:278`); dispatcher route `manage_livestock` → `LIVESTOCK_ACTION_HANDLERS.sell` (`livestock.ts:8-21`; `registry-livestock.ts:1449-1456,172-175`). Balanced `cash`/`livestock_sales` posting at `:1381-1400`; `counterpartyId` optional at `:1408-1410`. **Seed-1 probes:** spent-hen 29¢ with `ignoredArgs:['priceCentsPerHead','priceCentsPerKg']` and cash +148¢; prime 120¢ with poor-transport cash +433¢; `STANDSTILL_BLOCK` left all state unchanged.
- **Effect:** the core suspicion — dead helpers, advisory-only gates, caller-set prices or a no-op sale — is disproved: the cull sale is exposed, reachable, engine-priced, gated, mutated and settled to cash. [[lat.md/livestock-systems#Welfare and husbandry]] [[lat.md/marketing-channels]]
- **Fix:** none; preserve these behaviours when fixing F-01–F-07.

## F-09 — Low — gate rejections are not actionable

- **Evidence:** `sellLivestock` rejection payloads carry `daysRemaining`/`reason` for standstill (`registry-livestock.ts:1269-1279`), `withdrawalTicksRemaining` (`:1292-1301`) and gate data (`:1314-1316`) but no `enablingTool`, `retryAfterDays` or suggested `advance_one_day`/`end_day` call; `get_observation` opportunities do not include a cull-specific prerequisite step (`src/farmbench/engine/profit-opportunities.ts:133-136`).
- **Effect:** an agent must infer the recovery action from prose. The four-phase clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, [[lat.md/simulation#Phase clock]]) makes waiting legitimate, but the tool does not say so.
- **Fix:** add `enablingTool:'advance_one_day'` and `retryAfterDays` to every gate rejection and a `CULL_STANDSTILL` observation alert with the same fields.

## F-10 — Info — fixed-seed probe availability (EIO not reproduced)

- **Evidence:** the brief predicted `EIO reading ".../src/farmbench/core/rng.ts"` and intermittent 9p errors. In this run, `bun run farmbench run --seed 1` completed (1460 steps, `navCents:19359296`, `finalHash:8a648f99...`) and six inline `createRun({seed:'1'}) → createSession → invokeTool` probes plus two `exportToolSchemas()` probes succeeded with no EIO: (a) day-1 bought-herd sale → `STANDSTILL_BLOCK`, daysRemaining 6; (b) starter-herd spent-hen sale → `OK`, 29¢, caller prices ignored, cash +148¢, value unchanged; (c) a cull attempt after 7 days of un-fed attrition → `VALIDATION_ERROR` because head reached 0 while valueCents stayed 6,000,000; (d) poor/12h prime sale → `OK`, 433¢, violation recorded, reputation unchanged. The two schema probes established the F-01 gap (`head` present; `cullClass`/`monthsLate`/`basePriceCentsPerHead` absent).
- **Effect:** runtime evidence is available and is recorded as observed rather than fabricated; the predicted runtime unreproducibility did not materialise, so this audit combines source-verified caller chains, real probe outcomes and the committed artifact. [[lat.md/validity-evidence#Capabilities and disclosure]]
- **Fix:** none for this audit. Optionally make the 9p mount more robust in CI so future audits do not have to rely on intermittent availability.

## Recommended fix order

1. **F-02** — stop the NAV double-count and unify head/book-value decrement across sale, cull, auction and nightly tick; without it every downstream score claim is wrong.
2. **F-01** — expose `cullClass`/`monthsLate`/`cull_advice` on the provider-facing schema so a schema-following agent can actually select the curve it is meant to exploit.
3. **F-03, F-04** — make cull price, eligibility and class state-derived and observable before the sale, with one condition-score fallback.
4. **F-05** — settle transport mortality, reconcile shrink and move buyer standing on poor welfare.
5. **F-06, F-09** — pass full gate context, publish standstill/withdrawal in the observation and make rejections actionable.
6. **F-07** — add the `cull_response` fixed-seed driver/counterfactual, reconcile the validity prose with the committed artifact, and publish a cull price calibration band.
7. **F-08, F-10** — preserve the verified-working mechanics and probe harness; no change required.
