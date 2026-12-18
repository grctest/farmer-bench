# Stage 10 - NAV, resale and repeatability

**Verdict: Fully functional.** The camera is counted exactly once in the
automation NAV bucket at a condition-scaled capital basis, resale prices the
same basis, the equipment ledger account is not counted a second time, and
nothing resets the asset or its rules at the year boundary. (The adjacent
generator-capacity clearing in SC-16 lives in the power seam, not in the
camera's NAV.)

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `sell_automation` (`operations`, `M/A/E`, explicit closed schema with `assetId`); `get_nav_breakdown` publishes the buckets; `buy_automation` for the purchase. | source-verified |
| Registration / availability predicate | One entry each, no `available`/`prerequisite`. | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` order 76.5 (sell): reads the asset for echo data, then `sellAutomationAsset`. | source-verified |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`: proceeds `round(capital × condition/100)`, one `cash` debit / `equipment` credit, asset removed, power cleared only for the generator kind. | source-verified |
| Scheduler / Night caller | Wear and annual maintenance are the only other writers; no year-boundary reset exists (all writers are buy/use/service/sell/maintenance). | source-verified |
| Persisted state / invariants | Asset list and rules persist across years; condition 0 is legal but unsaleable (proceeds 0 → `PRECONDITION_FAILED`). | source-verified |
| Observation | `get_automation_status` lists the asset and condition; the observation automation view adds `ruleBound`/`lastRun`; the NAV breakdown carries `automationAssets`. | source-verified |
| Ledger / NAV settlement | NAV: `collectRawSums` adds `automationCapitalCents`; `assembleNav` applies the `automation` haircut and adds it once to the total; `NAV_BUCKET_BASES.automationAssets = 'basis'`; `NAV_BUCKET_PRODUCERS.automationAssets` names the installed-asset seam. The `equipment` ledger account is not summed into any bucket, so cash conversion to the asset and back is NAV-neutral at equal condition. | source-verified |
| Exact source symbol | `automationCapitalCents`, `navAssetTotalCents`/`NavBreakdown.automationAssets`, `sellAutomationAsset`, `NAV_BUCKET_PRODUCERS` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** Sale takes only `assetId`; there is no caller price.
- **Registration / availability.** Unconditional.
- **Handler.** `UNKNOWN_ID` for a missing asset; `PRECONDITION_FAILED` when
  proceeds are zero; success echoes `proceedsCents`, kind, condition and
  capital.
- **Engine mutation.** Removes the asset and posts one balanced entry.
- **Scheduler / Night caller.** The annual maintenance pass and wear continue
  to read the same records; the sale removes them from future Nights.
- **Persisted state / invariants.** A sale at condition 0 is refused, so the
  asset is never removed for free; the invariant still sees a valid list.
- **Observation.** The status view after a sale no longer lists the asset; the
  NAV breakdown drops the bucket by exactly the proceeds.
- **Ledger / NAV settlement.** At the same condition, purchase and sale are
  each NAV-neutral (cash ↔ automation). Wear reduces NAV by 4,000¢ per point
  on a 400,000¢ camera; service restores it for 300¢ per point.
- **Repeatability.** A second season reads the persisted `conditionPct`,
  `lastMaintenanceYearIndex` and the rule list unchanged; the day-1 maintenance
  pass charges again for the new year.
- **Exact source symbol / evidence.** `scoring.ts:349-359, 816, 904, 963, 986`,
  `automation-assets.ts:552-619` - source-verified.

## Stage checks

| Check | Result |
|---|---|
| Capital appears once in NAV | PASS (single `automationAssets` bucket) |
| Maintenance appears once in cash | PASS (`utilities`/`cash` at day 1) |
| Not double-counted with structure or power buckets | PASS: the automation bucket is separate; a generator's *physical* asset would sit in structures only if registered as infrastructure, which is a different record |
| Resale is condition-scaled with no caller price | PASS |
| A second season shows persisted condition, service due and rule binding | PASS by source (no reset writer); not runtime-probed |

## Notes

- The camera's full-condition resale equals its purchase capital, so the asset
  is a capital store rather than a depreciating machine; the economic
  consequence is in stage 12.
- `sell_automation` has no lien guard, but automation assets are not used as
  loan collateral anywhere (`credit.ts` has no automation read), so no pledged
  asset can be sold here.
