# Verification — reality vs intent (source-verified)

No `bun test`, full check chain, live model provider, or fixed-seed dispatcher
probe was run. **Runtime behavior was not re-probed**; no dispatcher path is
claimed to succeed. Every claim below is **source-verified** from the current
tree, with deterministic module-level schema/validation introspection (no state
mutation, no dispatcher call). Committed artifacts are dated **committed-artifact**
corroboration only; prior-remediation notes are **historical** leads.

## 1. Registry and dispatch chain

| Check | Current source | Result |
|---|---|---|
| Registry entries | `tools/registry/leases.ts#leasesToolEntries`: `create_lease` 28, `settle_negotiated_lease` 28.5, `lease_pasture` 29.3, `settle_crop_share` 29.5, `get_lease_status` 29.6, `give_lease_notice` 29.7, `terminate_lease` 29.8, CRP 30/…; `tools/registry/land-auctions.ts#landAuctionsToolEntries`: `get_land_auctions` 106, `bid_on_land_auction` 107, `request_rent_renegotiation` 108, `decide_rent_renegotiation` 108.5 | One entry per name; no shadow registration (fail: FCS-C1/C2 are schema gaps, not duplicates) |
| Assembly | `registry.ts#TOOL_REGISTRY` (844–905) sorts `orderedTools`, wraps dry-run domains (leases included), asserts duplicate names at 907–913 | Pass |
| Provider visibility | `registry.ts#providerVisibleTools` (968–970) = admitted registry + aliases; `exportToolSchemas` (1157) projects the same set | Pass for exposure of names; **Fail for FCS-C1/C2 argument parity** |
| Availability | `registry.ts#availableToolsForState` (1054–1088) applies phase, `available`, `prerequisite`, `hire_contractor`, `LIVESTOCK_ONLY_TOOLS`; lease tools have no prerequisite and phases `M/A/E` or `*` | Pass — reachable in opening state |
| Schema generation | `registry.ts#fallbackInputSchema` (435) → `input-schema-fallbacks.ts#fallbackArgKeysFor` (1401) merges per-tool keys with global `COMMON_TOOL_ARG_KEYS`; `mutationToolArgKeys` (392) narrows; `withRequiredArgs` (738) **replaces** the narrowed table with the global union; `canonicalizeProviderSchema` (468) drops alias duplicates only | **Fail — root cause of FCS-C1/C2 and FCS-L4** |
| Alias normalization | `registry-types.ts#normalizeToolArgKeys` (354) mirrors snake_case→camelCase without deleting; `TOOL_ARG_ALIASES` has no `decision`/`answer`/`requestId` entry | Fail for the decision verb (FCS-C1) |
| Dispatch validation | `runner/tool-validation.ts#validateToolArgs` (252–327): `tool.validationInputSchema ?? tool.inputSchema`; generated lease mutations use `validationSchemaFor('leases', true)` with `additionalProperties:false`; `unsupportedToolArgs` (134–160) rejects declared-but-unhonoured keys | **Fail for FCS-C1** (`decision`/`answer` rejected) |
| Handler invocation | `runner/dispatcher.ts#invokeToolCore` (1084) normalizes then calls `ToolDefinition.invoke` (1361–1362); guards and envelopes applied before/after | Pass as plumbing; not runtime-probed |

**Deterministic schema introspection (current source, no dispatcher):** module-level
`exportToolSchemas()` / `TOOL_REGISTRY` reads returned:

- `create_lease` (404 props): `parcel_id`, `leaseId`, `acres`,
  `annualRentCentsPerAcre`, `landlord_id`, `structure_id`, `action`, `dry_run`, …
  — **no `structure`**; `validationInputSchema` has 1993 props and *does* admit
  `structure`/`managerId` (the gap is provider visibility + schema policy).
- `decide_rent_renegotiation` (3 props): `action`, `verb`, `dry_run` — no
  `requestId`, no `decision`.
  `validateToolArgs({requestId,decision})` → `VALIDATION_ERROR must NOT have
  additional properties`; `validateToolArgs({action:'decide'})` → valid but the
  handler refuses.
- `request_rent_renegotiation` (405 props): `lease_id`, `proposedRentCents`,
  `proposedRentCentsPerAcre`, `requestedAnnualRentCents`,
  `requestedAnnualRentCentsPerAcre`, …
- `lease_pasture` (404 props): `acres`, `animal_unit_months`,
  `rate_cents_per_acre`, `rate_cents_per_aum`, `field_id`, `leaseId`, …
- `settle_crop_share` (hand-written, 16 props): `lease_id`, `structure`,
  `commodityCycleIndex`, `flexSharePct`, `revenueCents`, `triggerCents`,
  `bonusSharePct`, `lotId`, `inventoryLotId`, `bushels`, `quantity`,
  `priceCentsPerUnit`, `price`, `landlordSharePct`, `inputCostCents`, `dry_run`.
- `get_lease_status` (read, 10 props): `lease_id`, `structure_id`, `days`,
  `fromDay`, `toDay`, `yearIndex`, `zone_id`, `notice_id`, `limit`, `dry_run`.
- `get_land_auctions` (read, 8 props): `cursor`, `days`, `from_day`, `to_day`,
  `limit`, `year_index`, `zone_id`, `dry_run`.
- `bid_on_land_auction` (404 props): `auction_id`, `bidCents`,
  `bidCentsPerAcre`, `bid`, …

Committed tool manifests `docs/reference/tools/leases.json`,
`leases-3.json`, `leases-4.json`, `leases-9.json`, `leases-10.json`
(**committed-artifact**) show the same property sets; they corroborate, not
replace, the source derivation.

## 2. Caller search (named symbols / live callers)

| Symbol | Callers found | Interpretation |
|---|---|---|
| `lease-engine.ts#createLeaseAgreement` | `leases.ts:471`, `:617`, `:1498`; `land-auctions.ts:513`; `scenario.ts:568`; re-export `finance-system.ts:112` | Live for every creator |
| `LEASE_TERM_LENGTH_DAYS` / `START_DAY` / `END_DAY` | `lease-engine.ts:352,387,388,652,1661`; `leases.ts:2096,2107` | Live |
| `payableLeaseInstallmentCents` | `obligations-night.ts:408` inside `leaseRentNight` | Live; exact-day only (FCS-H1) |
| `leaseRentDueToday` | `lease-engine.ts:449` | Live |
| `cropShareSettlement` | `leases.ts:44`, `lease-engine.ts:1363`, `1530` | Live |
| `leaseStructureSettlement` | `lease-engine.ts:1227,1487`, `leases.ts:1689` | Live |
| `settleDueCropShare` | `lending-night.ts#settlementSweepsNight:130` → `finance-system.ts:183` | Live Night caller |
| `CROP_SHARE_KIND` | `obligations-night.ts:56`, `lease-engine.ts:1119,1166,1454`, `leases.ts:15,1723,1856` | Live |
| `flexLeaseRentCents` | `lease-engine.ts:587` | Live |
| `flexLeaseRentWithTriggerCents` | `lease-engine.ts:579` | Live |
| `cropShareFiftyFiftyCents` | `lease-engine.ts:524` | Live |
| `leaseImprovementCompensationCents` | `leases.ts:2099` | Live advisory only (no cash posts, as documented) |
| `renegotiateLeaseRent` | `land-auctions.ts:727` (request), `lease-engine.ts:1948` (decision) | Live; decision path unreachable by tool (FCS-C1) |
| `renewLeasesOnNoticeDay` | `lending-night.ts:131` → `finance-system.ts:183` | Live day-185 Night caller |
| `settleLeaseAuction` | `land-auctions.ts:429` | Live public bid handler only (internal helper, not a separate tool) |
| `leaseRenews` (`leases.ts` wrapper) | only public barrels `engine.ts:602`, `engine-finance.ts:119`, `api-manifest.json:685` | Re-export helper, no runtime caller; underlying `leaseRenewsAutomatically` is live in `leaseRenewalTerms` (716) |
| `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` | `leases.ts:242`, `lease-engine.ts:1587,1661`, `leases.ts#get_lease_status` | Live in status and renewal |
| `leaseInstallments` | `lease-engine.ts:313` | Live for even split |
| `gazingLeaseCents` (`grazingLeaseCents`) | `leases.ts:1423` | Live; mutual exclusivity enforced at `parcel-transfers.ts:235–237` |
| `acreageReportKey` | `programs.ts:963`, parsed at 977; used by filing/spot-check paths | Live; key is `acreage_report:<year>:<crop>:<acres>[:<day>]` — no lease/parcel binding |
| `pendingLeaseSettlements` | `leases.ts:1951` (`get_lease_status`) | Live observation; payable wall does **not** use it (FCS-M1) |
| `expireRentRenegotiationsForState` | `obligations-night.ts:401`, `lease-engine.ts:1919` | Live |
| `buildObservation` / `buildObservationTail` | `observe.ts:4013`, `observe-views.ts:4896`, prompts | Live |
| `scoreFarmRun` / `computeNav` | `scoring.ts:1291`, `:1032` | Live |
| `assertStateInvariants` | `invariants.ts:127`, lease assertions at 1413–1434, `assertLeaseRentObligations` at 1453 | Live |

## 3. Intent vs reality checks

| Intent (doc) | Current source | Verdict |
|---|---|---|
| `lat.md/land-water.md#Leases`: flex/crop-share terms selectable through `settle_crop_share` and `lease_pasture` | Only `create_lease` can set `structure`, and its provider schema omits it | **Fail (FCS-C2)** |
| `lat.md/tool-catalog.md#Provider schema surface`: generated mutation schemas keep described args only | `withRequiredArgs` exposes the ~400-key global union | **Fail (FCS-L4)** |
| `lat.md/finance-night.md#Tax and obligations`: lease rent on days 1 and 215, idempotent, shortfall posted | Confirmed; but no start-day accrual and exact-day-only gate | **Partial (FCS-H1)** |
| `lat.md/land-water.md#Leases`: termination notices term-scoped, stale notice cannot end a later term | Year-stamped key wins; duplicate legacy key still written | **Partial (FCS-L1)** |
| `lat.md/land-water.md#Leases`: `get_lease_status` hides no obligation; quote mirrors Night inputs | `settlements[].quotedLandlordCents` mirrors Night; `upcoming[].unpaid` hides missed installments | **Partial (FCS-H1)** |
| `lat.md/finance.md#Obligations, tax, and bankruptcy`: payable wall aggregates lease rent | Scheduled crop-share/flex items added at gross/base rent | **Partial (FCS-M1)** |
| `lat.md/information-programs.md#Programs`: acreage reports keyed by crop-year/crop/filed acres, cannot bind a lease | `acreageReportKey` = `acreage_report:<year>:<crop>:<acres>[:<day>]` | **Pass** |
| `lat.md/validity-evidence.md#Coverage and methodology`: "Agent-readiness v4 remediation sweep" subsection | No such heading in current doc | **Doc drift (FCS-L4)** |

## 4. Settlement, observation and durability

- **Ledger:** `postLedgerEntry` balanced-posting authority
  (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` / `postLedgerEntry`);
  lease rent debits `rent`, credits `cash` (`leaseRentNight` 460–486); crop-share
  landlord half debits `rent`, credits `cash` (`settleDueCropShare` 1369–1391);
  flex floor is `agreement.annualRentCents` (`Math.max` at 1242–1245). Once keys
  `settlement:lease-rent:<id>:<year>:<day>` and
  `settlement:uncovered:lease_rent:<id>:<day>:<year>` make the Night pass
  idempotent (415–425). No caller price reaches these postings.
- **Observation:** `get_lease_status` returns agreements + `upcoming` +
  `settlements` (1950–1951); `get_land_auctions` returns lots + renegotiations
  (277–289); `get_upcoming_obligations` returns the payable wall
  (`finance.ts:1177`); `buildObservation` publishes `cashFlow`/`cashFlowAlerts`
  and deadlines (`observe.ts:4072–4075, 4679–4688`).
- **Invariants:** `assertStateInvariants` (`invariants.ts:127`) checks unique
  lease id, unique active leased parcel, unique leased pasture field
  (1417–1434) and positive installments for fixed/grazing leases
  (1453–1477); flex/crop-share are intentionally excluded from the installment
  check because they settle through scheduled shares.
- **Scoring / NAV:** `scoreFarmRun` (1291) / `computeNav` (1032);
  `contractedLeaseRentCents` (1523) feeds `outstandingObligationsCents` (1554)
  and the `leaseRentLiability` audit line (948/998). `leaseRentLiability` is
  deliberately excluded from liability sums to avoid double counting. The
  `day < clock.day` paid inference is the NAV half of FCS-H1.
- **Persistence across tick/phase/year:** agreements, scheduled share items,
  notice markers and application keys are persisted plain state fields; renewal
  runs on day 185 (`renewLeasesOnNoticeDay` 1588); crop-share settlement is due
  on the scheduled day/year (`settleDueCropShare` 1164–1169). No replay was
  performed.

## 5. Fixed-seed dispatcher probe

**Skipped by operator instruction.** No model provider, no `bun test`, no
fixed-seed dispatcher probe. Runtime success of any tool path is **not**
asserted. All findings are source-derived; an impossibility or defect can be
established (FCS-C1/C2/H1), but persona profitability cannot.

## 6. Evidence inventory

| Evidence | Class |
|---|---|
| Current `src/farmbench/**` engine, tools, runner, core, state reads | source-verified |
| Module-level `exportToolSchemas()` / `TOOL_REGISTRY` / `validateToolArgs` introspection (no dispatcher, no model) | source-verified |
| `docs/reference/tools/leases.json`, `leases-3/4/9/10.json` provider property sets | committed-artifact (dated cross-check) |
| `docs/reference/scripted-year-baseline.json` (all three seeds unprofitable) | committed-artifact (dated cross-check) |
| `lat.md/land-water.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `scoring.md`, `information-programs.md`, `community-welfare.md`, `livestock-systems.md`, `enterprise-economics.md`, `validity-evidence.md`, `lat.md`, `provenance-integrity.md`, `README.md`, `CHANGELOG.md` | source-verified design intent (docs) |
| Prompt's "Current implementation notes (post-remediation)" FL-1/2/3/4/5/6 and "None confirmed" | historical (leads only; re-derived from source) |
| Sibling `prompt_results/agent-readiness-v6/land-expansion-leasing-farmer/findings-and-fixes.md` | historical (lead only; not used to establish status) |
| Runtime dispatcher playthrough / live provider | none — runtime not re-probed |
