# 01 — Identity, service ID and discovery

Verdict: **Fully functional** for the narrow identity/discovery checks. The discovery descriptor names the adjuster service and its human adjuster, is exported from the engine (not from a policy record), and all nine insurance tools (four crop, four non-crop, one status) are provider-visible exactly once. The named adjuster is a pure descriptor: no engine behaviour reads the name, contact, service area or 1–7-day response band, and `standingNeutral: true` records that by design.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Discovery descriptor exists | `src/farmbench/engine/insurance-engine.ts:73` `INSURANCE_ADJUSTER_SERVICE` | id `farmbench:insurance-adjuster`, domain `insurance` | source-verified |
| Named adjuster | same, `namedAdjuster` (`:77`) | Dale Ringwald, contact, serviceArea, `responseBandDays {min:1,max:7}` | source-verified |
| Response band is a label only | `rg responseBandDays|namedAdjuster` in `src/` | only the descriptor literal; no consumer | source-verified |
| Standing neutrality flag | `INSURANCE_ADJUSTER_SERVICE.standingNeutral` | `true`; no reputation call in insurance paths | source-verified |
| Expected tools | `INSURANCE_ADJUSTER_SERVICE.expectedTools` | lists the 5 crop/status tools; omits the 4 non-crop tools | source-verified |
| Service identity vs policy record | `INSURANCE_ADJUSTER_SERVICE` lives in engine; policies live in `state.insurance.policies` | distinct; descriptor returned beside policies | source-verified |
| Descriptor exposed to agent | `src/farmbench/tools/registry/observe.ts:1328` `get_insurance_status` | `adjusterService` in the tool payload | source-verified |
| Descriptor in Observation | `buildObservation` (`observe.ts:5509`) | **not** included; only via `get_insurance_status` | source-verified |
| Crop tools registered once | `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance` :217, `report_crop_loss` :555, `claim_prevented_planting` :840, `appeal_insurance_denial` :1157) | each count = 1 | source-verified (registry inspection) |
| Non-crop tools registered once | `get_non_crop_insurance` :1331, `enroll_non_crop_policy` :1502, `renew_non_crop_policy` :1655, `claim_non_crop_loss` :1696 | each count = 1 | source-verified (registry inspection) |
| Status tool registered once | `src/farmbench/tools/registry/observe.ts:1263` `get_insurance_status` | count = 1, phase `*` | source-verified |
| No placeholder/shadow registration | `TOOL_REGISTRY` filter on the 9 names | 0 placeholders, 0 duplicates | source-verified (registry inspection) |
| Provider schema export | `exportToolSchemas()` (`src/farmbench/tools/registry.ts:1208`) | all 9 names present once | source-verified (registry inspection) |
| Named adjuster in catalog | `src/farmbench/catalog/data/realism/insurance.json` | no adjuster/named person; catalog is rate metadata only | source-verified |
| `get_insurance_status` payload | `observe.ts:1263-1450` | `adjusterService`, `rmaDeadlines`, policies (with `holdActive`/`holdCleared`), non-crop policies, quotes | source-verified |

## Trace

- **Tool/action & schema.** `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss` are the `insurance`-domain mutations (phase `M/A/E`). `get_insurance_status` (observe, order 29) and `get_non_crop_insurance` (insurance, order 32) are `*` reads. All nine are in `providerVisibleTools()`/`exportToolSchemas()` once.
- **Registration/availability.** `insuranceToolEntries` is spread into `TOOL_REGISTRY` from `src/farmbench/tools/registry.ts`. `availableToolsForState(standard, phase)` returns all 9 in morning/afternoon/evening and the two read tools (`*`) at night; nothing in the group has an `available` predicate or prerequisite.
- **Handler.** `get_insurance_status` returns `adjusterService: INSURANCE_ADJUSTER_SERVICE` plus policy state from `state.insurance.policies` and decoded non-crop policy records from `state.programsState.applications`.
- **Engine mutation.** `INSURANCE_ADJUSTER_SERVICE` has no writer; the claim behaviour lives in `insurance-engine.ts` (`reportCropLossNotice`, `insuranceAppealDecision`, `cropClaimReadiness`, `indemnityCentsFromPolicy`) and is consumed by the tool handlers and Night settlement.
- **Observation/alert.** The descriptor is **not** part of `buildObservation`; an agent discovers it only by calling `get_insurance_status` (`observe.ts:1328`). No alert/notice points to the adjuster service by name.
- **Ledger/NAV.** None from the descriptor itself.

## Notes and gaps

- `expectedTools` omits the four non-crop tools even though they are part of the same service surface (Low, L-6).
- The descriptor's named adjuster and response band are not wired to any timing/settlement logic; the 1–7-day band is independent of the 7-day `CROP_ADJUSTER_HOLD_DAYS` constant. This is consistent with "code-driven adjuster service" but the label must not be read as a variable response model.
- `get_insurance_status` is the only discovery surface; a text-only agent that never calls it never sees the adjuster name or the RMA deadline map (the observation exposes only the named deadlines near their due date).
