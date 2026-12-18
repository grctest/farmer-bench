# Stage 2 - Purchase and scale gate

**Verdict: Partially functional.** The scale/cap/cash gates, id minting and the
single balanced posting are correct. Secondary gaps: a second camera can be
installed through the linked-id loophole (SC-05), `linkedId` is unvalidated
(SC-10), day-1 maintenance is charged on the purchase Night (SC-11) and the
asset invariant is thin (SC-12).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `buy_automation` generated schema `{action, assetKind}` (provider-visible); dispatch validation uses the broad closed operations schema, so `kind`/`linkedId` also validate if guessed. | source-verified |
| Registration / availability predicate | One entry, phase `M/A/E`, no `available`/`prerequisite`. Cash and scale are checked inside the engine. | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` order 76: `isAutomationAssetKind` → `buyAutomationAsset` → success data or mapped rejection (`ALREADY_INSTALLED` → `PRECONDITION_FAILED` with `enablingTool: get_automation_status`). | source-verified |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`: duplicate check, `scaleForAsset < minScale` → `SCALE_NOT_MET`, cap → `RECORD_CAP_EXCEEDED`, cash → `INSUFFICIENT_FUNDS`, then id mint and one ledger entry. | source-verified |
| Scheduler / Night caller | The purchase Night later runs `advanceInfrastructureNight`, the annual maintenance pass and the rule loop (see stages 4-6). | source-verified |
| Persisted state / invariants | Appends one `AutomationAssetState` and advances `programsState.funds.automation_asset_seq`; `assertLeverageState` re-checks the cap. | source-verified |
| Observation | `buy_automation` result echoes profile fields; `get_automation_status` and `projectAutomationView` list the asset with condition, kW and rule kind. | source-verified |
| Ledger / NAV settlement | Exactly one `postLedgerEntry` with `equipment` debit and `cash` credit of `profile.capitalCents`; `finance.cashCents` recomputed from the ledger. NAV prices the asset separately through `automationCapitalCents`. | source-verified |
| Exact source symbol | `buyAutomationAsset`, `scaleForAsset`, `nextSequenceAfter`, `AutomationAssetState`, `MAX_AUTOMATION_ASSETS` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** `buy_automation`. The camera needs only
  `{action: "buy_automation", assetKind: "security_camera"}`; no price or
  condition argument exists, so a caller cannot set the economics.
- **Registration / availability.** Always admitted in `M/A/E`; the camera's
  `minScale = 0` means an empty farm passes the scale gate. With the standard
  10,000,000¢ opening, 400,000¢ is affordable on day 1.
- **Handler.** Rejects an unknown kind with `UNKNOWN_PRODUCT`, then delegates.
  On failure it returns the original state (nothing mutated); on success it
  returns the purchased state.
- **Engine mutation.** `buyAutomationAsset` returns early on every failure
  before any ledger or state write, so a failed purchase posts nothing. Id is
  `AUTO-ASSET-<n>` from `nextSequenceAfter('AUTO-ASSET', assets, persisted seq)`
  - the persisted high-water mark means a sold asset's suffix is not recycled
  as long as `programsState.funds.automation_asset_seq` survives.
- **Scheduler / Night caller.** The same Night that follows a purchase runs
  `chargeAutomationAnnualMaintenance` (day 1) and, if a rule is bound, the
  asset loop of `runNightAutomations`.
- **Persisted state / invariants.** `automationAssets: { assets: [...] }` on
  `ExtendedSystemsState`; `lastMaintenanceYearIndex` is the dated stamp.
- **Observation.** The result data and the status tools expose the asset; the
  purchase id is visible in `assets[].id`.
- **Ledger / NAV settlement.** One entry, two postings, once. NAV moves from
  cash to the automation bucket at full condition, so a day-1 purchase is
  NAV-neutral; wear later reduces the bucket (stage 10).
- **Exact source symbol / evidence.** `automation-assets.ts#buyAutomationAsset`
  (lines 147-240), `operations.ts` order 76 - source-verified.

## Stage checks

| Check | Result |
|---|---|
| Rejects `SCALE_NOT_MET` | PASS in code, but unreachable for `minScale: 0` - the comparison is `scaleForAsset(...) < 0`, impossible for a non-negative acreage |
| Rejects `RECORD_CAP_EXCEEDED` | PASS (before cash check) |
| Rejects `INSUFFICIENT_FUNDS` | PASS |
| Mints `AUTO-ASSET-<n>` | PASS |
| Posts `equipment`/`cash` once | PASS |
| Calls `installGenerator` where applicable | N/A for camera (only `generator_auto_transfer`) |
| Minimum scale computed from real herd/field state | PASS (`scaleForAsset` → `scaleFor` reads `state.fields[].acres`) |
| Failed purchase posts nothing | PASS (all rejections return before `postLedgerEntry`) |

## Findings

- **SC-05 (Medium):** a second camera can be bought when each is linked to a
  different id; it adds no deterrence because the share is boolean.
- **SC-10 (Low):** `linkedId` is accepted for any kind without being checked
  against persisted herds/fields.
- **SC-11 (Low):** the annual maintenance stamp is not set at purchase, so a
  day-1 purchase is charged 30,000¢ that same Night.
- **SC-12 (Low):** `assertLeverageState` validates the cap and condition but not
  unique asset ids, `installedDay` bounds or `lastMaintenanceYearIndex`.
