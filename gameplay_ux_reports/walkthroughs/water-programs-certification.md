# Water, program and certification reports - verification walkthrough

> Verification of the acceptance criteria in the 7 `water-*.md`, 8 `program-*.md` and 6 `certification-*.md` plan-prompt reports against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists.

Shared surfaces referenced below: `src/_astro/src/components/game/water-desk.tsx` (WaterDesk), `src/_astro/src/components/game/irrigation-pass-wizard.tsx` (IrrigationPassWizard), `src/_astro/src/components/game/programs-desk.tsx` (ProgramsDesk), `src/_astro/src/components/game/certification-desk.tsx` (CertificationDesk), `src/_astro/src/components/game/program-application-wizard.tsx` (ProgramApplicationWizard), `src/_astro/src/game/water-plan.ts` (waterSources, capacityStatus, irrigationEstimate, stageWindow, winterisation, droughtBand), `src/_astro/src/game/program-plan.ts` (programPlan), `src/_astro/src/game/action-catalog.ts` (irrigate, certification), `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog), `src/_astro/src/game/language.ts` (explainCode), `src/_astro/src/components/game/journal-panel.tsx`, `src/_elysia/app/src/protocol.ts` (TurnContext, DeskViews), `src/_elysia/app/src/sessions/manager.ts#preview`, `src/_elysia/app/src/sessions/records.ts#collectEntityRecords`, `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`.

The `water`, `programs` and `certification` tool domains are not in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts`), so `manager.ts#preview` answers `DRY_RUN_UNSUPPORTED` ("This tool does not support dry-run preview") for their tool calls; only client-side estimates/plans can be previewed.

## water-01-domestic-well.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | WaterDesk "Guided irrigation" opens `irrigation-pass-wizard.tsx` (field -> amount -> review); `action-dialog.tsx` renders structured inputs, JSON only in the optional Expert panel |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `action-dialog.tsx` Review -> "Do it"; server preview is unavailable for water tools (`registry.ts#DRY_RUN_DOMAINS`, `manager.ts#preview`), only wizard estimates |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx` turns/inbox; WaterDesk record list and details |
| 4 | Irrigate from the well without JSON | met | `irrigation-pass-wizard.tsx` source buttons and mm controls; `action-catalog.ts` irrigate (`irrigate_field`, field target) |
| 5 | mm, litres, kWh and cents before confirmation | partial | `water-plan.ts#irrigationEstimate` shown in the wizard preview; values read "needs tariff"/"needs energy rate" when absent and are not repeated in the final form |
| 6 | Drought cut and today's deliverable water visible | partial | `water-plan.ts#droughtBand` gauge in the desk and wizard; `observe-alerts.ts#fieldDecisionProjection` publishes droughtSeverity/availabilityFactor but no deliverable-water figure is rendered |
| 7 | Right acres, expiry, remaining visible and renewable in place | partial | WaterDesk Water rights card (`waterRightLines`) shows acres/expires year/remaining; no in-place Renew, only `buy_water_right` in Quick actions |
| 8 | Winterisation deadline visible for weeks and completion confirmed | partial | Frost watch card shows deadline day and overdue count from `desks.infrastructure.winterisation`; no per-field countdown/checklist; winterise action in Quick actions; `water-fixes-winterisation.test.ts` WF-04 prices it once |
| 9 | Burst blocks irrigation, shows repair window, repaired | partial | Burst banner with repair button in `water-desk.tsx`; blocking/repair covered by `water-rights.test.ts` and `equipment-irrigation-pivot.test.ts` IP-02/IP-06; the repair window (`burstUntilDay`) is only in `get_winterisation_status`, not the banner |
| 10 | Blocked irrigation explains one reason and next action | partial | Wizard machine/right/field lines show reasons; `water-rights.ts#irrigationOrderGate` returns specific codes; `language.ts#explainCode` has no water codes and no next-action link |
| 11 | Rejected action changes nothing | met | `water-fixes-drought-acquisition.test.ts` WF-01 (no state touch) and WF-20 (rejected before ledger); `final-assets-water.test.ts` shared gates |
Notes: The guided irrigation path and the water desk are real; rights renewal in place, deliverable-water numbers and the repair window are missing.

## water-02-river-surface-right.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Guided wizard and structured purchase form exist, but there is no guided river-right purchase; the River source button only appears when a river record is projected (`irrigation-pass-wizard.tsx`) |
| 2 | Expensive/irreversible action previewed and confirmed | partial | ActionDialog confirmation; water domain is not dry-runnable so no server preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; WaterDesk sources/rights records |
| 4 | Buy a river right and irrigate without JSON | partial | `buy_water_right` is a Quick action with generated schema; no purchase wizard and no river entry in the field flow unless a river source record exists |
| 5 | River size and reliability advantage over the well shown before purchase | partial | Source comparison table shows LPM, reliability, tariff, limit with "Most reliable"/"Lowest tariff" badges; not shown in the purchase form and no explicit well-vs-river comparison |
| 6 | Drought state and today's effect visible before confirming | partial | Drought gauge in the wizard preview; `sources[].availabilityFactor` is published but not rendered as deliverable water |
| 7 | Field larger than the right's acres refused with acreage and fix | partial | `water-rights.ts` WATER_RIGHT_ACREAGE_EXCEEDED returns permittedAcres/requestedAcres; no next action and the UI code text is generic |
| 8 | Energy cost in cents before every pass | partial | `irrigationEstimate` cost line in the wizard; says "needs tariff" when no tariff is on hand |
| 9 | Cheaper source identified for the day with a reason | partial | "Lowest tariff" badge in the source table; `fieldDecisionProjection` computes `recommended`, but the UI ignores it and gives no reason |
| 10 | Burst pipe blocks and is repaired from the banner | met | Burst banner and repair button in `water-desk.tsx`; burst gate tested in `water-rights.test.ts` |
| 11 | Rejected pass changes nothing | met | `water-fixes-drought-acquisition.test.ts` WF-01/WF-20; `final-assets-water.test.ts` shared gates |
Notes: Source comparison is the strongest river surface; purchase guidance and day-specific source reasoning are missing.

## water-03-water-right-acquisition.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Water desk plus structured `buy_water_right` form; no guided acquisition flow |
| 2 | Expensive/irreversible action previewed and confirmed | partial | ActionDialog confirmation; no dry-run preview for water |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; Water rights card |
| 4 | Buy a right from a field card without JSON | partial | `selected-entity.tsx` lists field-targeted actions (irrigate) but no water purchase; acquisition lives in WaterDesk Quick actions |
| 5 | Price broken into understandable lines before purchase | unmet | No pre-purchase price breakdown; the source table shows only tariff and annual limit, cost appears in the settlement response |
| 6 | Covered acres and expiry shown before and after purchase | partial | Shown after in the Water rights card; before only as generic source row fields |
| 7 | Failed feasibility row is specific and offers next action | partial | WF-01/WF-08 refusals carry codes and drought details (`water-fixes-drought-acquisition.test.ts`, `water-fixes-tariff-observation.test.ts`); `language.ts` text is generic and no next action is offered |
| 8 | Refused application posts no cash | met | `water-fixes-drought-acquisition.test.ts` WF-01 and WF-20 |
| 9 | Right appears in Holdings and on the field card immediately | partial | Water rights card refreshes from records; no Holdings entry and no field-card water display |
| 10 | Expiry produces an inbox reminder before it lapses | unmet | No water-right expiry alert in `observe-alerts.ts` |
| 11 | Renewing extends expiry and shows the new date | partial | `buy_water_right` with `years` is the only renewal path; the rights card then shows `expires year N`, with no dedicated renew action |
Notes: Acquisition is a generic tool form; price transparency before commitment and expiry reminders are absent.

## water-04-irrigation-window-and-energy.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Wizard covers field/amount/source and stage window; no field-value ranking to pick "the most valuable field" |
| 2 | Expensive/irreversible action previewed and confirmed | partial | ActionDialog confirmation; no dry-run preview for water |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; WaterDesk "Today" energy line and records |
| 4 | Irrigate the most valuable field on the right day without JSON | partial | `water-plan.ts#stageWindow` shows stage, window days, weight and peak note; no value ranking |
| 5 | Crop stage and importance visible before the pass | partial | Stage badge plus "In peak water window · stage weight" note; importance is not explained beyond the weight |
| 6 | Energy cents before every pass and posted once after | partial | `irrigationEstimate.costCents` in the preview and today's energy line in the desk; once-only posting is engine-side, not shown as a receipt |
| 7 | Source comparison updates when the drought changes | partial | Drought gauge and source table share the drought data, but nothing marks a recomputed/updated comparison |
| 8 | Low pivot uniformity visible and costs yield | partial | Uniformity gauge in the wizard and pivot panel; yield cost is engine-only (`enh-irrigation-uniformity.test.ts`) |
| 9 | Sensor advice labelled with confidence, never truth | unmet | No sensor advice or confidence in the water surfaces (`info-desk.tsx` publishes confidence only for strip trials) |
| 10 | Failed pass explains the bound limit and next action | partial | WATER_RIGHT_EXCEEDED / WELL_CAPACITY_EXCEEDED carry remainingMm/remainingCapacityMm (`water-rights.ts`); no next action and generic UI text |
| 11 | Refused pass changes nothing | met | `final-assets-water.test.ts` shared gates; `water-fixes-drought-acquisition.test.ts` |
Notes: Stage-window and estimate surfaces exist; value ranking, sensor confidence and bound-limit guidance are missing.

## water-05-frost-and-winterisation.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Frost watch card plus the generic `manage_water_ops` frost action; no dedicated frost flow |
| 2 | Expensive/irreversible action previewed and confirmed | partial | ActionDialog confirmation; water domain has no dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; WaterDesk records |
| 4 | Protect a field from frost during the tutorial without JSON | partial | `manage_water_ops` action/field selects in the dialog; freeze-risk badge on the desk; no one-click protect |
| 5 | Forecast, fields at risk and cost before confirming | partial | Tonight/forecast min shown; fields at risk and arm cost are not listed before the call (WF-21 prices it in `midfixes-wl-water.test.ts`) |
| 6 | Protection capacity per night visible and enforced | unmet | No per-night capacity surface or rule displayed |
| 7 | Morning report says which fields were protected and hit | partial | Engine records survival (`v3-water-irrigation-fixes.test.ts`); the player only sees journal/inbox notices |
| 8 | Winterisation deadline, checklist and receipt | partial | Deadline and overdue count on the desk; no checklist; priced receipt is a ledger/inbox line (`water-fixes-winterisation.test.ts` WF-04) |
| 9 | Burst blocks, shows repair window, repaired from banner | partial | Banner with repair button; blocking tested; repair window not shown in the banner |
| 10 | Skipped action recorded with accepted risk | unmet | No skip surface; an overdue field simply bursts (`winterise-frost-irrigation-tasks.test.ts`) |
| 11 | Rejected action changes nothing | met | `midfixes-wl-water.test.ts` WF-21 (no debit on refusal, warm forecast refused); `water-fixes-winterisation.test.ts` |
Notes: Frost and winterisation are engine-complete but only reachable through the generic water-ops form and the deadline card.

## water-06-tile-drainage-system.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Drainage card plus install/repair Quick actions; no guided drainage flow |
| 2 | Expensive/irreversible action previewed and confirmed | partial | ActionDialog confirmation; no dry-run preview for water |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; WaterDesk Drainage card and records |
| 4 | Install drainage on a wet field and see it dry without JSON | partial | Structured install action and drainage condition display; field soil water/trafficability live in the field desk, with no before/after drainage view |
| 5 | Install price per acre, total and days previewed and confirmed | partial | `water-fixes-setback-tile.test.ts` WF-03 installs the published design at catalog price; no preview and no days figure |
| 6 | Invalid spacing, depth or coefficient refused inline with valid range | partial | Engine bounds validation (WF-03 unbounded coefficient refused before writes); schema min/max hints in the dialog; the error text is generic |
| 7 | Second installation on the same field refused clearly | partial | `field-work.ts` refuses with "field is already tiled"; no dedicated explanation in the UI |
| 8 | Waterlogging and trafficability change shown with numbers | partial | Field desk shows soil water/trafficable; WF-12 nightly trafficability tested; no drainage-specific numbers |
| 9 | Condition decay and annual maintenance visible and posted once | partial | Drainage card shows condition/due day; maintenance posting is engine-side with no once-post display |
| 10 | Blowout cut visibly and repaired with price shown first | partial | `repair_tile` action and condition gauge; repair price comes from `get_drainage_status`, not a preview |
| 11 | Blocked outlet visible with an unblock action | met | `water-desk.tsx` "outlet blocked" badge; `manage_water_ops` block/unblock; `final-assets-water.test.ts` helper coverage |
| 12 | Irrigation plus blocked drainage compounds, and the UI says so | unmet | No UI message; the interaction is engine soil-water math only |
Notes: Drainage has engine coverage and a record card, but no guided install, price preview or compounding warning.

## water-07-pivot-irrigation-field-seam.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Guided wizard and field-card action exist; the three-check flow is not enforced end to end |
| 2 | Expensive/irreversible action previewed and confirmed | partial | ActionDialog confirmation; no dry-run preview for water |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; WaterDesk records and pivot panel |
| 4 | Complete a pass from the field card without JSON | met | `selected-entity.tsx` shows field-targeted actions; `action-catalog.ts` irrigate targets a field and the dialog is structured |
| 5 | Three checks (machine, right, field) visible in one dialog | met | `irrigation-pass-wizard.tsx` preview lines Machine / Water right / Field |
| 6 | Broken pivot cannot apply water and the block names the pivot | partial | Machine line carries the action reason and the pivot panel shows status; `equipment-irrigation-pivot.test.ts` IP-01 gates capability, but the block does not name the pivot |
| 7 | Saturated or below-wilting field refused with next action | partial | `water-rights.ts` SATURATED / BELOW_WILTING_POINT refusals; the wizard's field line only checks trafficability and offers no next action |
| 8 | Budget strip clearly read-only | met | `irrigation-pass-wizard.tsx` budget strip renders gauges and text only |
| 9 | Per-zone factors shown in preview and receipt and applied once | partial | Engine writes per-zone effective mm (`v3-water-irrigation-fixes.test.ts`); preview/receipt show no zone factors |
| 10 | Failed pass leaves a persistent card with recovery action | unmet | Only the transient ActionDialog error; no persistent failure card |
| 11 | Refused pass changes nothing | met | `final-assets-water.test.ts` shared gates; `equipment-irrigation-pivot.test.ts` IP-05 |
Notes: The three-check preview and read-only budget are real; pivot naming, zone factors and a persistent failure card are missing.

## program-01-fsa-arc-plc.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | ProgramsDesk + ProgramApplicationWizard; the task spans `apply_grant`, `file_acreage_report`, `close_program_documents` and payment with no guided chain |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `program-plan.ts` preview and ActionDialog confirmation; programs domain is not dry-runnable |
| 3 | Result visible in journal/inbox and inspectable | partial | `journal-panel.tsx`; program applications persist as encoded strings in `programsState.applications`, so no structured program record is inspectable |
| 4 | Enrol, report acreage, close documents, collect payment without raw payload | partial | Each tool is a Quick action with a structured form; nothing links them or shows what remains |
| 5 | AGI ceiling, payment limit and 85% base-acre factor visible and explained | unmet | Engine constants only (`src/farmbench/engine/programs.ts`, `fsa.ts`); no UI copy |
| 6 | Three deadlines impossible to miss, each with a consequence | partial | `context.deadlines`, ProgramsDesk chips/related deadlines and `program-plan.ts` 14-day warnings; no per-program consequence text |
| 7 | Spot-check tolerance (5%) and failure path understandable and recoverable | unmet | No UI; spot-check mechanics are engine-only |
| 8 | Documents must be closed before payment, and the UI says so | partial | `close_program_documents` exists and the engine gates payment; no UI explanation |
| 9 | Payment posts exactly once with a statement | partial | `tests/programs-authority.test.ts` once-key idempotence; journal/inbox statement is generic |
| 10 | Rejected or missed case explained and suggests the next valid action | partial | Engine codes carry enablingTool; `language.ts#explainCode` is generic |
| 11 | AI cockpit can replay eligibility and the payment calculation | unmet | No AI cockpit in Guided Farm |
Notes: Only the generic desk, application wizard and tool forms exist; the FSA-specific teaching surfaces are absent.

## program-02-crp-conservation-reserve.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | ProgramsDesk + wizard; `enroll_crp` is a generic action and no parcel picker exists |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `program-plan.ts` preview and ActionDialog confirmation; no dry run |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox; CRP contract persistence is not a structured record |
| 4 | Find an eligible parcel, enrol, report and receive payment without raw payload | partial | `apply_grant` crp discloses eligibleParcels + `enrollingTool: enroll_crp`; no guided parcel selection |
| 5 | Long commitment and its lock clear before enrolling | partial | Catalog contract years and `final-finance-certification-programs.test.ts`; the term is not shown before enrolling in the UI |
| 6 | Planting prohibition explained and enforced with a recoverable message | partial | Engine records a `crp_planting` violation; no UI explanation or recovery path |
| 7 | CRP does not show ARC/PLC AGI or payment-limit rules | met | No AGI/payment-limit copy in `programs-desk.tsx` or `program-plan.ts` |
| 8 | Three deadlines visible with consequences | partial | `context.deadlines` and plan warnings; no consequence copy |
| 9 | Spot-check tolerance and failure path understandable | unmet | No UI |
| 10 | Payment posts exactly once and is traceable | partial | `tests/programs-authority.test.ts` CRP rental never posts twice; ledger/inbox trace only |
| 11 | AI cockpit explains eligibility and payment posting | unmet | No AI cockpit |
Notes: CRP has solid engine gates and once-only payment, but the player sees only generic forms and deadline chips.

## program-03-eco-carbon-cover.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Find the program, enroll a field, understand rate/term/fees without JSON | partial | ProgramsDesk/wizard; rate, term and fee come from `enroll_ecosystem_market_season` responses, not the UI |
| 2 | Enrollment, exit and clawback previewed and confirmed before money moves | partial | ActionDialog confirmation; no preview; clawback appears only in the cancel response (`wave-i-certifications-programs.test.ts`) |
| 3 | Credits pay only with the real practice and evidence, once per acre-year | partial | `ecosystem-evidence.test.ts` proves practice/evidence gates; no UI |
| 4 | Receipt shows credit units, rate, fee, net cash and NAV change | partial | `settle_ecosystem_credits` response; inbox text only, no NAV delta view |
| 5 | Stacking conflict explained, never silently allowed | partial | `program-plan.ts` warns on same kind/field and `ecosystem-evidence.test.ts` refuses a second program; ecosystem records are not listed in ProgramsDesk |
| 6 | Early exit shows clawback before confirmation and leaves a visible ledger line | partial | Engine clawback tested (`wave-i-certifications-programs.test.ts`); no pre-confirmation display |
| 7 | Contract status, evidence deadlines and payments survive the year and are inspectable | partial | Night expiry hook tested (`wave-i-certifications-programs.test.ts`); only generic records/inbox |
Notes: Engine rules are well covered; the UI has no ecosystem contract surface beyond generic records.

## program-04-eco-water-quality.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Enroll a field and see practice, unit, term and fee without JSON | partial | ProgramsDesk/wizard; details only in tool responses |
| 2 | Soil-test evidence real, dated and freshness-weighted in the UI | partial | `ecosystem-evidence.test.ts` requires a filed available soil test; no UI weighting |
| 3 | Credits shown in `lb-N-reduced` and converted to dollars on the receipt | partial | Catalog unit and settlement exist; inbox text only |
| 4 | Three-year term and early-exit clawback explained before enrollment | partial | Catalog term and engine clawback; no pre-enrollment UI |
| 5 | Stacking conflict with carbon or biodiversity blocked and explained | partial | Engine refusal (`ecosystem-evidence.test.ts`); `program-plan.ts` warning only |
| 6 | Payment posts once per acre-year and NAV change is visible | partial | Engine accounting; no NAV change display |
| 7 | Stale or invalid test shown as such with the next action | partial | Engine refuses unbacked evidence; no UI status or next action |
| 8 | Contract, evidence and payments survive the year boundary and are inspectable | partial | Persistence tested; generic records only |
Notes: Same generic ecosystem surface as program-03; evidence freshness and NAV deltas are not shown.

## program-05-eco-biodiversity.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Enroll habitat acres and see unit, rate, term and fee without JSON | partial | ProgramsDesk/wizard; only tool responses carry the numbers |
| 2 | Habitat practice and fresh remote-sensing evidence required and shown as real records | partial | `ecosystem-evidence.test.ts` (advisory vs filed imagery); no UI evidence record |
| 3 | Five-year term and early-exit clawback explained before enrollment | partial | Catalog term and engine clawback; no pre-enrollment UI |
| 4 | Stacking conflict with carbon or water quality blocked and explained | partial | Engine refusal; plan warning only |
| 5 | Pollinator-certification overlap surfaced as its own decision | unmet | No overlap handling found in the program engine or UI |
| 6 | Payment posts once per acre-year and NAV change visible | partial | Engine accounting; no NAV view |
| 7 | Habitat strip visible on the map and in text | partial | No map overlay (`farm-board.tsx`); only generic record text |
| 8 | Contract, imagery history and payments survive the year and are inspectable | partial | Persistence tested; generic records only |
Notes: No habitat map or pollinator-overlap decision exists; the rest is engine-only.

## program-06-feed-disaster-aid.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Find a live event, see the deadline and file a claim without JSON | partial | `claim_disaster_aid` is a structured Quick action; events/deadlines only appear as generic context |
| 2 | Claim amount always calculated, never entered | met | `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` computes the payment; caller acres are clamped to the filing/field |
| 3 | 30-day notice, required documents and 45-day lag visible at the right moments | partial | Constants and tool description; no UI timeline |
| 4 | Duplicate claim refused with a link to the existing one | partial | `ALREADY_FILED` returns the dedupeKey; no link/open action |
| 5 | Shared pool and recovery cap visible before and after filing | partial | `tests/disaster-aid-cap.test.ts` proves the cap; no UI pool view |
| 6 | One payment posts as other income, survives the year and appears in journal/NAV | partial | Ledger + scheduled payment; journal yes, no NAV display |
| 7 | Every rejection has a specific reason and next valid action | partial | Engine codes carry enablingTool; `language.ts` text is generic |
| 8 | Past claims remain inspectable after the event ends | partial | Encoded application strings and inbox entries only; no claim history view |
Notes: The engine computes and caps claims correctly; the player has no event, pool or claim-history surface.

## program-07-grazing-disaster-aid.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Tell grazing aid apart from feed aid without JSON | partial | `claim_disaster_aid` kind select and tool description; no dedicated aid surfaces |
| 2 | Claim requires a real forage event and pasture evidence from the farm | partial | Engine prerequisites and pasture systems; not explained in the UI |
| 3 | Amount calculated, never entered | met | `disaster-aid.ts#claim_disaster_aid` computes the payment and clamps caller acres |
| 4 | 30-day notice and 45-day lag visible at the right moments | partial | Constants/tool text only |
| 5 | Duplicate claim refused with a link to the existing one | partial | `ALREADY_FILED` + dedupeKey; no link |
| 6 | Recovery overlap panel prevents double payment with feed aid or insurance | partial | `tests/disaster-aid-cap.test.ts` shared ceiling; no panel |
| 7 | One payment posts from the grazing pool and survives year/NAV | partial | Pool keyed ledger/scheduled payment; no NAV view |
| 8 | Past claims remain inspectable after the event ends | partial | Generic records/inbox only |
Notes: Grazing aid is a `kind` of the same generic claim tool; the overlap panel and history are missing.

## program-08-eqip-cost-share.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Pick a practice, see the share split and request preapproval without JSON | partial | `apply_eqip_preapproval` Quick action; the 50%/40% split is only in `apply_grant` responses |
| 2 | Starting the practice before approval is blocked with a clear explanation | partial | `tests/programs-authority.test.ts` requires a persisted preapproval; the UI error is generic |
| 3 | CRP stacking conflict surfaced and blocked | partial | Engine PROGRAM_CONFLICT and `program-plan.ts` warning; no dedicated panel |
| 4 | Payment derived from practice cost and published share, not a typed amount | met | `tests/programs-authority.test.ts` rejects caller-declared cost; `apply_grant` computes the share |
| 5 | Receipt reconciles promised and paid cost-share, difference explained | partial | `apply_grant` discloses the cost-share math; no receipt view |
| 6 | One payment posts after the lag and survives year/NAV | partial | `tests/programs-authority.test.ts` EQIP lag; journal only |
| 7 | Application, work and payment history remain inspectable | partial | Encoded applications and inbox; no history surface |
Notes: EQIP authority is correct in the engine; the UI offers only the preapproval form and generic feedback.

## certification-01-organic.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | CertificationDesk + ProgramApplicationWizard + `apply_certification` form; no certification-specific flow |
| 2 | Expensive/irreversible action previewed and confirmed | partial | Wizard plan preview and ActionDialog confirmation; certification domain is not dry-runnable |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox; certification applications project as generic `application` records (`records.ts#collectEntityRecords`), which the CertificationDesk CERT_KIND filter does not match, and fields are capped at 14 |
| 4 | Student can tell organic takes three years and cannot complete this season | partial | `get_certifications` returns transitionYears/unreachableThisRun; the UI does not render it |
| 5 | Application fee and per-acre basis shown before confirmation | partial | `feeCents` appears on the record after applying; catalog fee per acre is only in `get_certifications`; wizard plan can show a fee line |
| 6 | Records with missing evidence cannot be logged and explain what is needed | partial | `admin-fixes-certification.test.ts` C-04 corroboration; `log_certification_record` form; no UI guidance |
| 7 | Premium appears only for eligible buyers with complete records | partial | `markets-certification-contracts.test.ts` transition gate; `wave-i-certifications-programs.test.ts` no records/no premium; desk shows hints only |
| 8 | Audit and suspension states persistent and recoverable | partial | Audit/suspension fields persist; `admin-fixes-certification.test.ts` C-08..C-11; no recovery UI |
| 9 | Duplicate applications never charge twice | met | `certification.ts#apply_certification` ALREADY_ENROLLED guard before the fee; `admin-fixes-certification.test.ts` C-01/C-02 |
| 10 | Timeline persists across year boundaries and is inspectable | partial | Application state persists; the desk shows only scalar fields, no timeline |
Notes: The engine has strong certification gates; the UI is a generic record browser plus the shared application wizard.

## certification-02-organic-transitional.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Generic certification desk/wizard/form |
| 2 | Expensive/irreversible action previewed and confirmed | partial | Confirmation yes; no dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox and generic records |
| 4 | Tell transitional apart from full organic and why it is reachable now | partial | `get_certifications` exposes transitionYears/reachableThisRun; not in the UI |
| 5 | 1,500¢/acre fee and 9% premium shown before and after applying | partial | Fee after via record; 9% premium only in tool output; nothing before |
| 6 | Two evidenced records required; missing ones block the premium with a next action | partial | Catalog requirement 2 and engine `recordsComplete`; no UI counter or next action |
| 7 | 35% audit chance and any audit event explained and recoverable | partial | `get_certifications` auditProbabilityPct; no UI |
| 8 | Premium only on eligible outlets with a reason when absent | partial | Engine outlet gate; no reason in the UI |
| 9 | No duplicate charge possible | met | ALREADY_ENROLLED guard (`certification.ts#apply_certification`) |
| 10 | Journey toward full organic visible | unmet | No transition timeline in the UI |
Notes: Transitional organic's advantages live in the tool payload; the desk does not explain reachability or the premium difference.

## certification-03-welfare-certified.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Generic certification desk/wizard/form |
| 2 | Expensive/irreversible action previewed and confirmed | partial | Confirmation yes; no dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox and generic records |
| 4 | Understand welfare is tied to herds/processors, not fields and grain buyers | unmet | No UI copy; only the `apply_certification` tool description mentions practice records |
| 5 | Processor standing visible and its changes explained | unmet | `get_welfare_report` exists as a tool, but no desk shows processor standing or changes |
| 6 | Premium only on eligible outlets with complete records | partial | Engine outlet/record gates; hints only |
| 7 | Activation timing honest when the transition cannot finish this season | partial | `get_certifications` unreachableThisRun; not rendered |
| 8 | Audit and suspension persistent and recoverable | partial | State fields and engine audit tests; no recovery UI |
| 9 | Duplicate applications never charge twice | met | ALREADY_ENROLLED guard |
| 10 | Full timeline inspectable after the run | partial | Fields persist; no timeline view |
Notes: Welfare's herd/processor framing and processor standing have no player-facing surface.

## certification-04-grass-fed.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Generic certification desk/wizard/form |
| 2 | Expensive/irreversible action previewed and confirmed | partial | Confirmation yes; no dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox and generic records |
| 4 | Understand grass-fed is about pasture and grazing evidence, not just a label | partial | Catalog eligible crops/hints and tool description; no UI explanation |
| 5 | Grazing records logged with evidence and visible in a season summary | partial | `log_certification_record` exists; no season summary |
| 6 | Premium only on eligible outlets with complete records | partial | Engine gates; hints only |
| 7 | Activation timing honest when the transition cannot finish this season | partial | Tool output only |
| 8 | Audit and suspension persistent and recoverable | partial | Engine tests; no recovery UI |
| 9 | Sale preview separates base price from the premium line | unmet | `settlement-preview.ts` has no certification premium line and `market-depth.tsx` shows no premium breakdown |
| 10 | Duplicate applications never charge twice | met | ALREADY_ENROLLED guard |
Notes: The grazing-evidence story and the premium line in a sale preview are missing.

## certification-05-local-csa.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Generic certification desk/wizard/form |
| 2 | Expensive/irreversible action previewed and confirmed | partial | Confirmation yes; no dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox and generic records |
| 4 | Identify which buyers require certification and pay the local CSA premium | partial | Buyer directory/standing exists, but no outlet shows a certification requirement |
| 5 | 12% premium only on eligible sales, with a reason when not | partial | Engine premium settlement; no sale-line reason |
| 6 | Fee and obligations shown before applying | partial | Fee after on the record; obligations only in tool output |
| 7 | Records with evidence gate the premium and explain what is missing | partial | Engine record gate; no UI explanation |
| 8 | Audit and suspension persistent and recoverable | partial | Engine tests; no recovery UI |
| 9 | Unknown outlet requirement treated as not eligible, never optimistically | partial | `admin-fixes-certification.test.ts` C-11 outlet gate; no UI display of the resolution |
| 10 | Duplicate applications never charge twice | met | ALREADY_ENROLLED guard |
Notes: Buyer-requirement resolution is invisible to the player; only the engine outcome exists.

## certification-06-pollinator-friendly.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Generic certification desk/wizard/form |
| 2 | Expensive/irreversible action previewed and confirmed | partial | Confirmation yes; no dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal/inbox and generic records |
| 4 | Explain the two evidence streams: habitat work and low-drift spray practice | partial | Hint groups and `log_certification_record`; no explanation of the two streams |
| 5 | Buffer distance visible on the map and as text | partial | Spray buffer checks are text-only in the crop desk; `farm-board.tsx` has no buffer overlay |
| 6 | A risky spray warns before commitment and names the hazard | partial | `pest-triage-wizard.tsx` bloom warning and crop-desk label checks; not tied to the certification |
| 7 | Premium only with complete records and eligible outlets | partial | Engine gates; hints only |
| 8 | Audit and suspension persistent and recoverable | partial | Engine tests; no recovery UI |
| 9 | Fee and obligations shown before applying | partial | Fee after on the record; nothing before |
| 10 | Duplicate applications never charge twice | met | ALREADY_ENROLLED guard |
Notes: Pollinator evidence streams and buffer geography are the main gaps; duplicate charging is guarded.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`): irrigation receipts; water service in the wizard; certification/program matching; capacity ownership split.
- **Still open:**
  - all 21 sub-reports remain open (21 in-progress); the walkthrough's own tables count 30 met, 159 partial and 17 unmet criteria.
  - The guided irrigation path and the water desk are real; rights renewal in place, deliverable-water numbers and the repair window are missing.
  - Source comparison is the strongest river surface; purchase guidance and day-specific source reasoning are missing.
  - Acquisition is a generic tool form; price transparency before commitment and expiry reminders are absent.
  - Stage-window and estimate surfaces exist; value ranking, sensor confidence and bound-limit guidance are missing.
  - Drainage has engine coverage and a record card, but no guided install, price preview or compounding warning.
  - The three-check preview and read-only budget are real; pivot naming, zone factors and a persistent failure card are missing.
  - ...and 15 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
