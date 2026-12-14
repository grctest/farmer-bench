# Verification walkthrough: sales reports 55-72

Evidence-only review of the acceptance criteria in `gameplay_ux_reports/sales-prompts/55-72`.
Each criterion was checked against the repository source and tests (no app run, no full suite).
`met` requires cited evidence; `partial` exists with a named missing surface; `unmet` means nothing in the repo does it.

## 55-biogas-revenue-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `build_digester`/`settle_biogas_revenue`/`apply_digestate` exist (src/farmbench/tools/registry/diversification.ts:325-389) and appear only as generic "More tools" entries humanized in src/_astro/src/game/action-catalog.ts:712-727; no biogas card or guided flow. |
| 2 | Expensive/irreversible action has preview + confirmation | met | ActionDialog Details -> Review -> confirm (src/_astro/src/components/game/action-dialog.tsx:101-119); the markets domain accepts dry run (src/farmbench/tools/registry.ts:218-230), so Review executes the preview. |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt renders only the code (src/_astro/src/components/game/journal-panel.tsx:137-168; envelope carries ok/name/code only, src/_elysia/app/src/sessions/manager.ts:874-891); no revenue ticket. |
| 4 | Locked state explains what unlocks the digester | partial | Engine refusal names `requiredHead`/`currentHead`/`enablingTool: buy_livestock` (src/farmbench/engine/diversified-enterprises.ts:1083-1095), but no locked card exists; the journal only shows the code ("Scale not met." fallback, src/_astro/src/game/language.ts:32-39). |
| 5 | Building shows capital, revenue and payback | partial | Dry-run details can surface `capitalCents` and `annualRevenueCents` (src/farmbench/engine/diversified-enterprises.ts:1187-1198) via PreviewResults; no payback field and no build dialog. |
| 6 | Annual revenue lands in cash with a ticket tied to the digester | partial | Cash posts once per year with a keyed ledger entry (src/farmbench/engine/diversified-enterprises.ts:1214-1300; tests/energy-settlement.test.ts:224); result data has `revenueCents` but no settlement-ticket line matches it (src/_astro/src/game/settlement-preview.ts:30-38). |
| 7 | Digestate application changes field nutrients visibly | met | `applyDigestate` raises soil nitrogen (src/farmbench/engine/diversified-enterprises.ts:1590-1618; tests/unit/engine/diversified-enterprises.test.ts:73-99); soil N metrics are projected (src/farmbench/engine/observe-views.ts:2029-2033) and rendered (src/_astro/src/components/game/field-desk.tsx:77). |
| 8 | Project card tracks cumulative revenue against capital | unmet | No project card and no cumulative-revenue projection; `get_enterprise_status` reports only `lastSettledYearIndex` (src/farmbench/tools/registry/diversification.ts:505-539). |
| 9 | Failed build leaves farm unchanged and names the blocker | partial | Tool returns the original state and data names the blocker (src/farmbench/tools/registry/diversification.ts:342-348; src/farmbench/engine/diversified-enterprises.ts:1083-1095), but the UI only shows the failure code. |
Notes: Engine build/settle/digestate path is tested; the dashboard has no biogas surface, ticket or project tracking.

## 56-ecosystem-credit-sale-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `get_ecosystem_markets`/`enroll_ecosystem_market`/`verify_ecosystem_credits`/`settle_ecosystem_credits` (src/farmbench/tools/registry/advanced-systems.ts:287,1910,2039,2121) are generic forms in More tools; no programme board. |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Confirmation exists (src/_astro/src/components/game/action-dialog.tsx:101-119), but the `ecosystem_markets` domain is not in DRY_RUN_DOMAINS (src/farmbench/tools/registry.ts:218-230), so Preview returns `DRY_RUN_UNSUPPORTED` (src/_elysia/app/src/sessions/manager.ts:689-697). |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal shows the code only (src/_astro/src/components/game/journal-panel.tsx:137-168); `get_ecosystem_markets` text reaches the inbox (src/_elysia/app/src/sessions/manager.ts:202-214); `desks.sales.ecosystem` is unrendered (src/_elysia/app/src/protocol.ts:796, no reader in src/_astro/src). |
| 4 | Enroll, evidence, verify, sell without a tool name | partial | The four tools exist but each opens a generic schema form reached from the alphabetical tool index (src/_astro/src/components/game/tool-index-dialog.tsx); no enrollment card or checklist. |
| 5 | Evidence gates visible; stale evidence cannot verify silently | partial | Engine hard-fails enrollment without filed evidence (tests/unit/fail-closed-evidence.test.ts:301) and imagery freshness is checked (src/farmbench/engine/ecosystem-markets.ts:345); no evidence checklist is rendered. |
| 6 | Credit paid exactly once; ledger shows the path | partial | Settlement refuses a second payment (`ALREADY_SETTLED`, src/farmbench/tools/registry/advanced-systems.ts:2148-2156) and posts once (tests/unit/engine/ecosystem-markets-supply-shocks.test.ts:240); the UI does not show which path paid. |
| 7 | Clawback debits cash, explained with reason and amount | partial | Engine pays from cash then books a payable (tests/unit/engine/enh-eco-clawback.test.ts:105-166); the dashboard shows only the envelope code. |
| 8 | Expired credits retired visibly and do not pay | partial | Night expiry exists (src/farmbench/engine/ecosystem-markets.ts:639-690) and settlement requires status verified (src/farmbench/tools/registry/advanced-systems.ts:2136-2140); no expiry calendar or visible retirement. |
| 9 | Pending, paid and NAV treatment distinguishable | partial | The global NAV badge exists in src/_astro/src/components/game/farm-summary.tsx, but no ecosystem line or pending/paid ledger distinguishes them. |
Notes: Engine lifecycle is covered by tests; every player-facing ledger, evidence and expiry surface is missing.

## 57-custom-hire-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `post_custom_offer`/`record_ancillary_income` (src/farmbench/tools/registry/finance.ts:2467,2520) and `quote_custom_job`/`accept_custom_job` (src/farmbench/tools/registry/market-channels.ts:1406,1422) are generic forms; no custom-hire card or job board. |
| 2 | Expensive/irreversible action has preview + confirmation | met | Finance and markets domains accept dry run (src/farmbench/tools/registry.ts:218-230) and ActionDialog has Review plus confirm (src/_astro/src/components/game/action-dialog.tsx:101-119). |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt shows only code (src/_astro/src/components/game/journal-panel.tsx:137-168); no settlement ticket or standing card. |
| 4 | Offer published, job booked, income settled without a tool name | partial | All three tools exist but only as generic forms; `sales.customHire` (offers, standing, cap) is projected (src/farmbench/engine/observe-views.ts:1320-1331) and unrendered in src/_astro/src. |
| 5 | Settlement tied to a published offer; no arbitrary amount | met | `record_ancillary_income` requires a listed offer and ignores caller `rateCents`/`units` (src/farmbench/tools/registry/finance.ts:2587-2620); offer posting is idempotent (src/farmbench/tools/registry/finance.ts:2492-2496). |
| 6 | Margin breakdown visible before accepting a job | partial | `quote_custom_job` returns rate, units, deadline, licence, owner hours and standing (src/farmbench/engine/custom-job-market.ts:289-322), but no margin table is rendered. |
| 7 | Phase caps enforced and explained when they bind | partial | Caps truncate income (src/farmbench/engine/custom-job-market.ts:396-415) but the UI shows only the refusal code; no cap meter. |
| 8 | Late job debits cash or standing and explains both effects | partial | Late liability is computed in src/farmbench/engine/custom-job-market.ts:416-420, but no UI explains the cash/standing effects. |
| 9 | Cancelling shows the penalty before confirmation | unmet | No cancel tool or cancel-preview flow is registered for custom jobs (src/farmbench/tools/registry/market-channels.ts, src/farmbench/tools/registry/finance.ts). |
Notes: Offer-bound settlement and caps are engine-supported; the guided services loop and cancellation preview do not exist.

## 58-forage-seed-byproduct-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Bale, test and sell hay without JSON or tool name | partial | `manage_forage` (src/farmbench/tools/registry-work-order-forage.ts:38) and `sell_forage` (src/farmbench/tools/registry/markets.ts:685) are generic More-tools forms; no Forage card. |
| 2 | Tested-vs-untested difference shown before paying for a test | unmet | Sale price uses `testedRfv` (src/farmbench/tools/registry/markets.ts:787) and lab tests resolve later (src/farmbench/engine/forage.ts:815-826), but nothing shows the price difference before the test fee is paid. |
| 3 | Seed is purchase-only; a sale attempt explains why | partial | `byproductSaleGate` blocks seed sales with a reason and `order_input` path (src/farmbench/engine/diversified-enterprises.ts:304-316; used in src/farmbench/engine/market-system.ts:1413; test tests/unit/sales-tails-energy.test.ts:85-91); the UI shows only the refusal code. |
| 4 | Each byproduct row states buyer existence and price | unmet | No byproduct panel; no per-row buyer-available projection in src/_elysia/app/src/protocol.ts:778-798 or src/_astro/src/components/game/market-depth.tsx. |
| 5 | Hay/byproduct sale previews, confirms, settles once | partial | Markets dry run plus ActionDialog give preview/confirm (src/_astro/src/components/game/action-dialog.tsx:101-119); one-time settlement follows inventory consumption, but no receipt is rendered. |
| 6 | Result visible in journal/inbox, inspectable from the lot screen | partial | Journal shows the code (src/_astro/src/components/game/journal-panel.tsx:137-168); inventory is aggregated so there is no lot screen (src/_elysia/app/src/sessions/observation.ts:691-731). |
| 7 | Stored hay shows age and quality-decay warning | partial | Storage desk shows held days and risk flags for grain lots (src/_astro/src/components/game/storage-desk.tsx:259-335) and hay spoilage feeds price (src/farmbench/tools/registry/markets.ts:788-789); no hay-specific age/decay warning. |
| 8 | Failed test/sale/seed order leaves farm unchanged and names next action | partial | Refusals return the original state with `enablingTool` in data (src/farmbench/tools/registry/markets.ts:723-745; src/farmbench/engine/diversified-enterprises.ts:304-316); the UI shows only the code. |
Notes: Forage engine (cure, test, baled provenance) is well tested (tests/unit/engine/forage.test.ts), but the hay-lot and byproduct experience is absent.

## 59-florist-direct-bunch-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Bunch and sell to the florist without JSON or tool name | partial | `sell_direct` is a markets tool with a guided Market desk (src/_astro/src/components/game/market-desk.tsx) and the sale wizard (src/_astro/src/components/game/grain-sale-wizard.tsx); no florist card or bunching surface. |
| 2 | Breakdown (base, grade, standing, labour) before confirming | partial | The dry-run ticket can show base/net (src/_astro/src/game/sale-estimate.ts:16-52) but no labour or separate grade/standing lines; florist labour is charged in src/farmbench/tools/registry/market-channels.ts:990-1000. |
| 3 | Off-grade bunch blocked with named reason and next action | partial | Engine grade gate (src/farmbench/engine/direct-channels.ts:64-77) refuses with data; the journal shows only the code. |
| 4 | Daily bunch capacity visible before and after | partial | Capacity is enforced and remaining is returned (src/farmbench/tools/registry/market-channels.ts:960-975,1396-1400; tests/flower-demand.test.ts), but no capacity meter is projected or rendered. |
| 5 | Standing changes shown with the delivery outcome | partial | BuyerBoard shows score/band/fee bands (src/_astro/src/components/game/market-depth.tsx:236-365); no post-sale standing delta. |
| 6 | Player-typed price has no effect and the UI says so | partial | Engine ignores caller price and echoes `ignoredArgs` (src/farmbench/tools/registry/market-channels.ts:1373-1400; tests/unit/anti-mint.test.ts:88-130); the UI never says so. |
| 7 | Result visible in journal/inbox and inspectable from buyer card | partial | Journal shows code only (src/_astro/src/components/game/journal-panel.tsx:137-168); BuyerBoard exists but is not linked to the result. |
| 8 | Failed delivery leaves cash, inventory, standing unchanged and explains why | partial | Refusals return the original state with reason data (src/farmbench/tools/registry/market-channels.ts:968-1010); the UI shows only the code. |
Notes: Florist channel, grade, capacity and labour logic exist and are tested; the breakdown, capacity meter and standing-delta UX do not.

## 60-flower-cull-compost-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Route cull flowers to compost or waste without JSON or tool name | partial | `sell_direct` cull channel, `collect_waste` (src/farmbench/tools/registry/operations.ts:190), `manage_manure` and `donate` exist as generic forms; no Cull Tray. |
| 2 | Cull lot marked unsellable; real cull buyer quote not a blanket block | partial | Engine routes cull only to the cull channel (src/farmbench/engine/direct-channels.ts:50-77); SaleableLots shows grade but no unsellable marker and no cull-channel quote (src/_astro/src/components/game/market-depth.tsx:47-140). |
| 3 | Unsound flowers cannot be donated; block explains why | partial | `donate` refuses unsound lots via safety blocks with enabling data (src/farmbench/tools/registry/community.ts:1449-1460); the journal shows only the code. |
| 4 | Compost feedstock debited from cull lot; finished compost bounded and visible | partial | Compost windrows are built/turned (src/farmbench/tools/registry/manure-storage.ts:90) and status is shown (src/_astro/src/components/game/manure-desk.tsx:279-283); no cull-lot feedstock debit or finished-compost bound is evidenced. |
| 5 | Unmanaged cull lot shows pending waste cost before charge | partial | Waste duty cost and deadlines exist (src/farmbench/tools/registry/operations.ts:222-236; src/_astro/src/components/game/manure-desk.tsx:209-268); no per-cull-lot pending cost. |
| 6 | Disposal/donation results in journal/inbox, inspectable | partial | Journal shows only the code (src/_astro/src/components/game/journal-panel.tsx:137-168); no cull/compost record view. |
| 7 | Failed route/blocked donation leaves cash, inventory, standing unchanged | partial | Refusals return the original state (src/farmbench/tools/registry/community.ts:1449-1460; over-cap donation test tests/unit/workerfixes-community.test.ts:115-144); no test for the unsound path and no UI explanation. |
Notes: Compost and waste tools exist; there is no cull-routing surface or trust-building block card.

## 61-flower-bouquet-value-added-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Start batch, inspect finished lot, sell without JSON or tool name | partial | ProcessingDesk hosts a guided ProcessingBatchWizard (src/_astro/src/components/game/processing-batch-wizard.tsx) that opens the generic processing form; the final action form is still schema-driven and there is no finished-lot screen. |
| 2 | Preview stems consumed, labour, output and shelf life | partial | The wizard preview shows input quantity, expected output and shelf life when reported (src/_astro/src/game/processing-plan.ts:127-176); stems consumed and labour are not shown. |
| 3 | Cull-stem bouquet visibly discounted, never premium | partial | Engine keeps the persisted grade and a caller label cannot upgrade it (tests/unit/engine/enh-bouquet-grade.test.ts:141; src/farmbench/tools/registry/markets.ts:180-200), but no finished-lot grade badge exists in the UI. |
| 4 | Expired lot cannot be sold; block explains disposal | partial | Engine refuses with `EXPIRED_PRODUCT` and points at `dispose_expired_finished_good` (src/farmbench/engine/value-added-processing.ts:336-352; tests/unit/processing-fixes-gates.test.ts:221-249); the journal shows "Expired product." with no disposal link (src/_astro/src/game/language.ts:32-39). |
| 5 | Shelf-life countdown on lot and workshop card | partial | Shelf life is a field line only if the record reports it (src/_astro/src/game/processing-plan.ts:139-146); no countdown and no workshop card. |
| 6 | Published price used; typed price ignored and said so | partial | Engine ignores caller price (src/farmbench/tools/registry/markets.ts:897-927) and grade register is authoritative (tests/unit/processing-fixes-gates.test.ts:265-280); the UI does not say so. |
| 7 | Every batch and sale in journal/inbox, inspectable | partial | Journal receipt per turn (src/_astro/src/components/game/journal-panel.tsx:137-168); Records dialog lists ids only (src/_astro/src/components/game/records-dialog.tsx). |
| 8 | Failed batch or sale leaves stems, cash, inventory unchanged | met | Graded-lot blocks are returned before any write (src/farmbench/engine/value-added-processing.ts:336-352) and the expired-sale refusal plus disposal path is tested (tests/unit/processing-fixes-gates.test.ts:221-249). |
Notes: The processing wizard gives a real guided shell; recipe, labour, shelf-life countdown and finished-lot inspection are missing.

## 62-flower-specialty-contract-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Read an offer, sign, book a slot, deliver without JSON or tool name | partial | `sign_specialty_contract`/`file_specialty_document`/`get_specialty_terms`/`settle_specialty_contract` (src/farmbench/tools/registry/markets-specialty.ts:372,560,765,811) are generic forms; no contract screen. |
| 2 | Premium and shortfall penalty shown before signing | partial | Terms are available via `get_specialty_terms` (src/farmbench/tools/registry/markets-specialty.ts:765) and contract records, but the signing form shows no premium/penalty comparison. |
| 3 | Required documents and variety identity on contract and delivery lot | partial | Contract record fields are inspectable in the Market desk (src/_astro/src/components/game/market-desk.tsx), but the delivery lot carries no identity badge (inventory aggregated, src/_elysia/app/src/sessions/observation.ts:691-731). |
| 4 | Wrong-variety/missing-document delivery refused with enabling action | partial | Engine refuses with data (src/farmbench/tools/registry/markets-specialty.ts:811-930; tests/unit/engine/credit-insurance-specialty-contracts.test.ts:280); the UI shows only the code. |
| 5 | Missed slot posts visible shortfall charge and journal entry | partial | Shortfall is booked by settlement (src/farmbench/engine/flower-contract.ts; src/farmbench/tools/registry/markets-specialty.ts:811) but the journal shows only a code, not the charge detail. |
| 6 | Contract cancelled with penalty preview | unmet | No specialty-contract cancel tool is registered (src/farmbench/tools/registry/markets-specialty.ts:372-811). |
| 7 | Settlement inspectable from the contract screen | partial | Settlement records are visible in the Settlement desk (src/_astro/src/components/game/settlement-desk.tsx); there is no contract screen. |
| 8 | Refused delivery leaves cash and inventory unchanged | met | The settlement handler returns the original state on refusal (src/farmbench/tools/registry/markets-specialty.ts:811-930) and the contaminated-lot downgrade path is tested (tests/unit/engine/credit-insurance-specialty-contracts.test.ts:244). |
Notes: Terms, documents and settlement live in the engine; the offer card, slot calendar, identity feedback and cancel flow do not.

## 63-flower-grade-premium-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Inspect grade, compare buyers, sell without JSON or tool name | met | Market desk combines SaleableLots (grade, haircut, net/unit) and BuyerBoard (src/_astro/src/components/game/market-depth.tsx:47-365) with the guided sale wizard (src/_astro/src/components/game/grain-sale-wizard.tsx). |
| 2 | Every grade shows its haircut and reasons | partial | Haircut is shown as a percent and combined line (src/_astro/src/components/game/market-depth.tsx:99-140; src/_astro/src/game/sale-estimate.ts:16-52); grade reasons are not shown. |
| 3 | Grade not editable at sale; UI says where it came from | partial | Engine uses the persisted grade and ignores a caller label (tests/unit/engine/enh-bouquet-grade.test.ts:141; src/farmbench/tools/registry/market-channels.ts:149-205), but the UI has no provenance statement and optional grade inputs are still displayed. |
| 4 | Standing shown with band, score and moving events | partial | BuyerBoard shows band/score/multiplier and fee bands (src/_astro/src/components/game/market-depth.tsx:236-365); defaults/blacklist appear in MarketingSignals (src/_astro/src/components/game/market-depth.tsx:438-460), no event history. |
| 5 | Combined grade-and-standing price previewed before settlement | met | `netQuoteCentsPerUnit` combines grade discount and standing multiplier (src/farmbench/engine/observe-views.ts:796-804) and is previewed by the settlement ticket (src/_astro/src/game/sale-estimate.ts:16-52; tests/sale-estimate.test.ts:22-35). |
| 6 | Suspended buyer blocks sale with explanation and alternative | partial | Blacklist/default state is visible (src/_astro/src/components/game/market-depth.tsx:438-460) and engine blocks (src/farmbench/tools/registry/markets.ts:749-760); no blocked-sale card with an alternative outlet. |
| 7 | Result visible in journal/inbox and inspectable from the lot | partial | Journal code-only receipt (src/_astro/src/components/game/journal-panel.tsx:137-168); lot detail is only the table row. |
| 8 | Failed sale leaves lot, cash, standing unchanged | met | Sale handlers return the original state before mutation (src/farmbench/tools/registry/markets.ts:196-205,745-760) and caller-price neutrality is tested (tests/unit/anti-mint.test.ts:88-130). |
Notes: This is the strongest flower report - grades, haircuts and standing are genuinely visible; only reasons, provenance and blocked-buyer recovery are missing.

## 64-flower-holiday-demand-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | See a holiday window, plan a cut, sell into it without JSON or tool name | partial | Holiday demand and capacity run in the engine (src/farmbench/engine/flower-enterprise.ts; tests/flower-demand.test.ts) but the dashboard has no holiday calendar or cut planner. |
| 2 | Price chart marks holidays and separates forecast band from closes | unmet | No flower price chart exists in src/_astro/src; MarketingSignals only lists generic forecasts (src/_astro/src/components/game/market-depth.tsx:365-494). |
| 3 | Daily capacity visible, enforced, clear message at limit | partial | Capacity is enforced with `CAPACITY_EXCEEDED` and no mutation (src/farmbench/tools/registry/market-channels.ts:960-975; tests/flower-demand.test.ts:96-110); no capacity display. |
| 4 | Unsold perishable stock warned and written down | partial | Unsold supply is culled at settlement (tests/flower-demand.test.ts:112-148) and cooler decay runs at Night (tests/flower-cooler.test.ts:253-303); no flower-specific warning panel. |
| 5 | Player-entered price has no effect and UI says so | partial | Engine ignores caller headroom/price (tests/flower-demand.test.ts:149); the UI does not say so. |
| 6 | Realized sale in journal/inbox with price vs forecast | partial | Journal shows only the code (src/_astro/src/components/game/journal-panel.tsx:137-168); no price-versus-forecast line. |
| 7 | Failed sale or spoiled lot explained and visible | partial | Engine codes exist (src/farmbench/tools/registry/market-channels.ts:968-1010); the UI only shows the code. |
| 8 | Workers needed for a holiday spike shown with cost | unmet | No holiday staffing surface in src/_astro/src or the sales projection (src/_elysia/app/src/protocol.ts:778-798). |
Notes: The timing logic is engine-rich but invisible; the two chart/worker criteria have no implementation at all.

## 65-oilseed-sunflower-buyer-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Tell oilseed from ornamental by unit and product name alone | met | Lot rows show product id and unit (src/_astro/src/components/game/market-depth.tsx:79-140; src/_astro/src/components/game/grain-sale-wizard.tsx:108-130) and the catalog separates lb seed from bunch flowers (tests/unit/flowers.test.ts:204). |
| 2 | Sale dialog always names unit and price basis | partial | The grain sale wizard names unit and $/unit (src/_astro/src/components/game/grain-sale-wizard.tsx:108-160); the ActionDialog sale form does not. |
| 3 | Unit-incompatible outlet refuses with redirect, no cash moves | partial | Engine redirects by unit (src/farmbench/tools/registry/market-sale-redirect.ts:35-77) and spot refuses non-bu lots (src/farmbench/tools/registry/markets-tool-sell-spot.ts:137-152) with the original state; the UI shows only the code, no redirect button. |
| 4 | A lot cannot be paid twice through two outlets | met | Sales consume inventory and settlement is once-keyed; caller-price neutrality across outlets is tested (tests/unit/anti-mint.test.ts:62-130). |
| 5 | Each product card shows inventory, quote and matching buyer | partial | No product cards; lot rows show inventory and quote (src/_astro/src/components/game/market-depth.tsx:47-140), matching buyer is absent. |
| 6 | Settlement in journal/inbox, inspectable from the lot | partial | Journal shows the code (src/_astro/src/components/game/journal-panel.tsx:137-168); no lot detail screen. |
| 7 | Failed sale leaves the lot unchanged | met | Refusals return the original state (src/farmbench/tools/registry/markets-tool-sell-spot.ts:137-152) and are exercised by tests/unit/anti-mint.test.ts. |
Notes: The engine already teaches "two products, two units"; the dashboard only shows it as a lot-table row.

## 66-agritourism-season-revenue-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Host an event without JSON or tool name | partial | `offer_agritourism` is a markets tool in More tools (src/farmbench/tools/registry/diversification.ts:152-185); no Agritourism card or hosting dialog. |
| 2 | Out-of-season/over-limit refused with reason and fix | partial | Engine refuses with `OUT_OF_SEASON`/`CAPACITY_EXCEEDED` and bounds (src/farmbench/engine/diversified-enterprises.ts:509-563; tests/unit/engine/diversified-enterprises.test.ts:25-43); the journal shows only the code. |
| 3 | Non-crop policy requirement visible before large headcount | partial | Engine returns `INSURANCE_REQUIRED` with `enroll_non_crop_policy` (src/farmbench/engine/diversified-enterprises.ts:522-530); there is no policy banner. |
| 4 | Gross revenue and labour as separate numbers before/after | partial | Success data returns only `revenueCents` (src/farmbench/tools/registry/diversification.ts:170-183); `labourCostCents` is stored on the event (src/farmbench/engine/diversified-enterprises.ts:600-607) but is not returned or previewed. |
| 5 | Standing's effect on gross explained in one sentence | partial | `standingFactor` changes revenue (src/farmbench/engine/diversified-enterprises.ts:564-570) but is not reported or explained. |
| 6 | Event result in journal/inbox and event history | partial | Events persist (src/farmbench/engine/diversified-enterprises.ts:601-607) and `get_enterprise_status` reports them (src/farmbench/tools/registry/diversification.ts:424-440); the journal shows only a code and there is no history table. |
| 7 | Refused event leaves cash and standing unchanged | met | Refusals return before any ledger or standing write (src/farmbench/engine/diversified-enterprises.ts:509-563) and are tested (tests/unit/engine/diversified-enterprises.test.ts:25-43). |
Notes: Season, headcount, policy and labour gates are real; the hosting surface and the revenue/labour split are not.

## 67-hunting-lease-easement-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Compare, enroll, complete a duty without JSON or tool name | partial | LandDesk shows easement records and a More-tools action set (src/_astro/src/components/game/land-desk.tsx:180,493-525); enrollment and duty tools remain generic forms (src/farmbench/tools/registry/land-enterprises.ts:23-126). |
| 2 | Committed acres removed from crop planner and map explains why | partial | Engine restricts cropping (`enterpriseUse`, src/farmbench/engine/land-enterprises.ts:247-260; test tests/unit/engine/land-enterprises.test.ts:228) but the crop planner/map shows no committed-acres overlay (src/_astro/src/components/game/crop-desk.tsx). |
| 3 | Payment amounts and duty dates visible before enrolling | partial | Advisory quotes are published by reads without posting (tests/land-enterprise-gates.test.ts:208-235) and easement rows show payment fields (src/_astro/src/components/game/land-desk.tsx:493-525); the enroll form is a plain acres field with no band readout. |
| 4 | Duties in calendar and inbox before due | partial | Duty alerts exist with `enablingTool` (tests/unit/engine/land-enterprises.test.ts:184-227); the Alerts tab lists them as text (src/_astro/src/components/game/journal-panel.tsx:249-265), not a calendar. |
| 5 | Early termination shows exact clawback before confirmation | met | `terminate_land_enterprise` is operations (dry-run capable, src/farmbench/tools/registry.ts:218-230) and returns `clawbackPreviews`/`amountCents` (src/farmbench/tools/registry/land-enterprises.ts:79-90; src/farmbench/engine/land-enterprises.ts:656-709), shown in the Review stage (src/_astro/src/components/game/action-dialog.tsx:101-119). |
| 6 | Payments in named accounts, not duplicated | met | Keyed posting at enrollment and Night never rebooks (tests/land-enterprise-gates.test.ts:163-207; src/farmbench/engine/land-enterprises.ts:229-246). |
| 7 | Missed duty visible with a recovery action | partial | The alert carries `enablingTool: honour_land_enterprise_duty` (tests/unit/engine/land-enterprises.test.ts:184-227) and appears in the Alerts tab, but the UI offers no recovery button. |
| 8 | Forged per-acre rate has no effect | met | Payment derives from published bands (`LAND_ENTERPRISES`) and enrolled acres only (src/farmbench/engine/land-enterprises.ts:204-218), not caller input. |
Notes: A strong engine story (clawback, keyed payment, cropping restriction) with a reading layer that stops at the easement table.

## 68-noncrop-insurance-claim-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy a policy and file a claim without JSON or tool name | partial | A guided claim wizard exists (src/_astro/src/components/game/insurance-claim-wizard.tsx; opened from src/_astro/src/components/game/finance-desk.tsx:380-395) but policy purchase/renewal are generic More-tools forms (src/farmbench/tools/registry/insurance.ts:1248,1383). |
| 2 | Coinsurance rule explained with payout fraction before loss | partial | Coinsurance math is engine-side (src/farmbench/engine/insurance-engine.ts; tests/unit/engine/enh-slice-08b.test.ts:289-330) and the wizard shows policy coverage lines (src/_astro/src/game/insurance-plan.ts:160-185); no coinsurance meter or payout fraction. |
| 3 | 30-day notice deadline visible from damage event onward | partial | `CLAIM_NOTICE_DAYS = 30` (tests/unit/engine/insurance-night-wiring.test.ts:425) and policy deadlines warn within 14 days (src/_astro/src/game/insurance-plan.ts:190-199; src/_astro/src/components/game/journal-panel.tsx:52-54); not tied to the damage event. |
| 4 | Payout bounded by the event, never a player-entered loss | met | `lossCents` is only a hint clamped to the documented loss (src/farmbench/tools/registry/insurance.ts:1424-1490) and the notice clock ignores `lossDay` (src/farmbench/tools/registry/insurance.ts:1444-1452). |
| 5 | Duplicate claim refused and existing claim shown | partial | Duplicates are refused (`ALREADY_FILED`, tests/unit/engine/enh-slice-08.test.ts:300-325; tests/unit/contractfixes-insurance.test.ts:68-86); the UI shows the code, not the existing claim. |
| 6 | Indemnity in journal/inbox exactly once | partial | Night posts it exactly once (tests/unit/engine/insurance-night-wiring.test.ts:100-155); the journal shows a code and the inbox excludes claim tools (src/_elysia/app/src/sessions/manager.ts:202-214). |
| 7 | Late or denied claim explained with next action | partial | `appeal_insurance_denial` exists (src/farmbench/tools/registry/insurance.ts:938) with a 60-day window test (tests/unit/engine/insurance-night-wiring.test.ts:190-248), but the denial is not linked to the appeal in the UI. |
Notes: The claim wizard is real progress, but coinsurance, the notice countdown and the appeal link are not surfaced.

## 69-prevented-planting-indemnity-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | See coverage basis and file PP claim without JSON or tool name | partial | The claim wizard lists policies and coverage fields (src/_astro/src/components/game/insurance-claim-wizard.tsx; src/_astro/src/game/insurance-plan.ts:160-185); the PP form itself is a generic action and the guarantee formula is absent. |
| 2 | APH history, coverage level and price basis shown together and explained | partial | APH is computed from harvest history (tests/unit/engine/enh-slice-08b.test.ts:163-214) and coverage is shown, but no APH chart or price-basis explanation exists. |
| 3 | Premium split farmer/subsidy visible | partial | Night bills only the farmer share (tests/unit/engine/insurance-night-wiring.test.ts:157-189); the policy card shows premium but not the subsidy. |
| 4 | Notice and acreage-report deadlines visible before they pass | partial | Deadlines tab plus 14-day policy warnings (src/_astro/src/components/game/journal-panel.tsx:52-54; src/_astro/src/game/insurance-plan.ts:190-199) and `ACREAGE_REPORT_MISSING` (src/farmbench/tools/registry/insurance.ts:783-792); no planting-window strip. |
| 5 | Player yield cannot inflate the guarantee | met | Guarantee is `aph * coverageLevel * projectedPrice` from policy (src/farmbench/engine/insurance-engine.ts:246-250) and `guaranteeCentsPerAcre`/`factor` inputs are ignored (src/farmbench/tools/registry/insurance.ts:920-930). |
| 6 | Second notice shows existing claim and pays nothing | partial | Dedupe refuses `ALREADY_FILED` (src/farmbench/tools/registry/insurance.ts:868-880) and tests cover second events/acres (tests/unit/engine/enh-prevented-planting.test.ts:209-257); the UI shows only the code. |
| 7 | Indemnity posts once and is inspectable | partial | Night settles exactly one indemnity (tests/unit/engine/enh-prevented-planting.test.ts:141-178; tests/unit/engine/insurance-night-wiring.test.ts:100-155); the journal shows a code and the inbox excludes it. |
| 8 | Late or incomplete claim explained with next action | partial | Engine returns `DEADLINE_PASSED`/`ACREAGE_REPORT_MISSING` (src/farmbench/tools/registry/insurance.ts:726-753,783-792); the UI shows only the code. |
Notes: Guarantee integrity is solid; the coverage summary, APH history, premium split and deadline strip are missing.

## 70-revenue-protection-guarantee-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Compare coverage, enroll and understand the guarantee without JSON or tool name | partial | Enrolment is a generic More-tools form (src/farmbench/tools/registry/insurance.ts:177); the finance desk shows policy coverage/premium (src/_astro/src/components/game/finance-desk.tsx:300-340) but there is no coverage comparison. |
| 2 | Guarantee formula shown with current inputs | partial | The policy record carries aph, coverage level and projected price (src/farmbench/engine/insurance-engine.ts:104-125) and the guarantee helper exists (src/farmbench/engine/insurance-engine.ts:246-250); no formula/meter is rendered. |
| 3 | Projected and harvest prices visible, effect explained | partial | Both prices are policy fields (src/farmbench/engine/insurance-engine.ts:111-121) and are inspectable on the record page (src/_astro/src/components/game/record-page.tsx:58-72), but no price-pair view explains their effect. |
| 4 | Premium and subsidy shown separately | partial | `premiumCents`/`subsidyPct` exist (src/farmbench/engine/insurance-engine.ts:112-114) and premium is shown (src/_astro/src/components/game/finance-desk.tsx:317-330); subsidy is not rendered. |
| 5 | Player price or APH has no effect on the guarantee | met | Guarantee derives from the policy record (src/farmbench/engine/insurance-engine.ts:246-250); APH comes from history and caller `aph` is ignored at enrolment (src/farmbench/tools/registry/insurance.ts:340-407, tests/unit/engine/enh-slice-08b.test.ts:163-214). |
| 6 | Duplicate/late claim pays nothing, shows existing claim or deadline | partial | Repeated crop-loss reports are `ALREADY_FILED` with one notice (tests/unit/contractfixes-insurance.test.ts:68-98); the UI shows only the code. |
| 7 | Year-end indemnity posts once and is visible | partial | Indemnity posts once at Night (tests/unit/engine/insurance-night-wiring.test.ts:100-155); visibility is a journal code, not a settlement receipt. |
Notes: The guarantee math is trustworthy but invisible; the whole teaching value (formula, price pair, subsidy) lives only in raw record fields.

## 71-warehouse-receipt-collateral-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Pledge, borrow, pay off, release and sell without JSON or tool name | partial | Tools are generic forms (src/farmbench/tools/registry/finance-credit.ts:747,863,955,1292,1339,1351) while FinanceDesk shows the credit line and collateral table (src/_astro/src/components/game/finance-desk.tsx:408-470,700-770); no lender card or pledge flow. |
| 2 | Eligible vs ineligible lots distinguished with a reason | partial | Ineligibility reasons are returned by the pledge tool (src/farmbench/tools/registry/finance-credit.ts:786-805) and the engine projects pledged lots (src/farmbench/engine/observe.ts:2870-2935); no collateral drawer lists eligible/ineligible lots in the UI. |
| 3 | Borrowing base rises once per pledge; duplicate refused | partial | `recordCollateralPledge` is idempotent (src/farmbench/engine/lender.ts:640-651) so the base rises once, but a duplicate returns `OK` with `alreadyPledged: true` instead of refusing (src/farmbench/tools/registry/finance-credit.ts:812-853). |
| 4 | Every sale outlet blocks a pledged lot and offers the release path | partial | Engine guards cover spot, product, direct and elevator paths (src/farmbench/tools/registry/markets.ts:196-205,745-760,989-1000; src/farmbench/tools/registry/markets-tool-sell-spot.ts:217-243; tests/unit/engine/enh-lien-outlets.test.ts:78-170); the UI shows only the refusal code, no Pay off/View loan buttons. |
| 5 | Payoff preview shows principal, interest and NAV effect | partial | Finance dry run shows `payoffCents`/`remainingDebtCents` (src/farmbench/tools/registry/finance-credit.ts:972-1055; dry run supported, src/farmbench/tools/registry.ts:218-230), but no interest line and no NAV effect. |
| 6 | Release confirmed visibly before sale is possible | partial | Release is a state fact (src/farmbench/engine/lender.ts; tests/unit/engine/finance-credit-chunk24.test.ts:255-300) but the UI has only the journal code, no release confirmation card. |
| 7 | All money movements in journal/inbox | partial | Journal receipt shows each turn (src/_astro/src/components/game/journal-panel.tsx:137-168); the inbox excludes finance write tools (src/_elysia/app/src/sessions/manager.ts:202-214) and there is no ledger view. |
| 8 | Forged "released" argument does not unlock a lot | met | Release state is read from persisted applications, not caller args (src/farmbench/engine/lender.ts:640-651; src/farmbench/tools/registry/finance-credit.ts:972-980). |
Notes: Lien enforcement is solid and tested; the lender card, lot badges, blocked-sale recovery and NAV payoff preview are missing.

## 72-deferred-payment-fee-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Compare cash vs deferred and understand the fee without JSON or tool name | partial | The deferred contract is created by `sign_marketing_contract` (src/farmbench/tools/registry/markets.ts:422) as a generic form; MarketingSignals shows fee bands but no cash-vs-deferred comparison (src/_astro/src/components/game/market-depth.tsx:365-494). |
| 2 | Fee itemized (bushels, days, rate) before acceptance | partial | The schedule is engine-side (`deferredPayStorageFeeCents`, tests/unit/engine/calibrated-finance.test.ts:63-64) and fee bands are shown (src/_astro/src/components/game/market-depth.tsx:438-460); no per-offer fee breakdown. |
| 3 | Net receivable, due day and buyer standing visible at booking | partial | Contract data includes payment day and receivable (src/farmbench/engine/marketing-contracts.ts:1460-1472); buyer standing is shown in BuyerBoard (src/_astro/src/components/game/market-depth.tsx:236-365), but no booking preview combines them. |
| 4 | Player-entered fee has no effect; UI says schedule is fixed | partial | Caller fee overrides are validated against the published band (src/farmbench/engine/marketing-contracts.ts:1605-1625); the UI does not state the schedule is fixed. |
| 5 | Buyer-default haircut explained with its amount | partial | Engine haircut is published and applied (src/farmbench/engine/marketing-contracts.ts:143-150,858-880; tests/unit/engine/markets-lien-buyer-default.test.ts:174) but the journal only shows an envelope. |
| 6 | Collection posts cash once on the due day, visible in journal | partial | Receivables collect at Night exactly once (src/farmbench/engine/marketing-contracts.ts:844-880; tests/unit/engine/markets-finance.test.ts:177); the journal shows only a cash delta and code. |
| 7 | Withdrawn or rebooked sale fails closed and is explained | partial | Contract cancellation economics exist (src/farmbench/engine/marketing-contracts.ts:1573-1650) but no deferred-specific withdraw/rebook refusal is surfaced in the UI. |
| 8 | Receivables ledger and collection calendar agree | unmet | No receivables ledger or collection calendar exists in src/_astro/src; records list ids only (src/_astro/src/components/game/records-dialog.tsx). |
Notes: Booking, storage fee, haircut and Night collection are engine-complete and tested; the decision-support UI (comparison, fee breakdown, ledger, calendar) is wholly absent.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`): market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell.
- **Still open:**
  - all 18 sub-reports remain open (18 in-progress); the walkthrough's own tables count 20 met, 114 partial and 8 unmet criteria.
  - Engine build/settle/digestate path is tested; the dashboard has no biogas surface, ticket or project tracking.
  - Engine lifecycle is covered by tests; every player-facing ledger, evidence and expiry surface is missing.
  - Offer-bound settlement and caps are engine-supported; the guided services loop and cancellation preview do not exist.
  - Forage engine (cure, test, baled provenance) is well tested (tests/unit/engine/forage.test.ts), but the hay-lot and byproduct experience is absent.
  - Compost and waste tools exist; there is no cull-routing surface or trust-building block card.
  - The processing wizard gives a real guided shell; recipe, labour, shelf-life countdown and finished-lot inspection are missing.
  - ...and 12 more per-report Notes lines in the walkthrough above.
- **Verification:** spot-checked in source: `contract-book.tsx:696` exports ContractBook and `market-desk.tsx:1019` renders it.
