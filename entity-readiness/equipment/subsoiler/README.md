# Subsoiler individual-entity audit — index

Scope: one entity, the `subsoiler` tillage T1 implement ("Subsoiler"), audited end to end against current `src/` only. Not a tillage-enterprise, whole-farm, or season audit. All findings are **source-verified** against the files cited with `file:line`; no dispatcher probe, `bun test`, full check chain, or live provider was run. Runtime behavior is **not re-probed**.

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, acquisition cash/lead, wear, breakdown, repair, auction/NAV and a generic compaction write-back are live; the defining deep-tillage seams (depth/shank settings, draft/width-derived capacity, tractor-attachment and horsepower enforcement at dispatch, implement fuel/cold truth) are absent or bypassable. |
| Economic viability | **Not verifiable** from source only. No authorized fixed-seed run; work-order capacity is caller-controlled, so per-pass cost/benefit cannot be derived. Published seed-3 whole-farm reference profit is **committed-artifact** evidence, not subsoiler-entity evidence. |

## Analysis frame (declared, not runtime-probed)

- Seed: 1 (declared frame only; no dispatcher probe authorized)
- Ruleset: `standard` (`engine/run-config.ts#parseRulesetId`); canonical opening `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID:23`)
- Horizon: 365 days / 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR:12`, `#TICKS_PER_CROP_YEAR:30`)
- Evidence classes: `source-verified`, `committed-artifact`, `runtime-probed` (none), `historical`
- Adjacent prior audits (agent-readiness*/, sales) were not consulted for status; only current `src/` established findings.

## Stage documents (one per prompt §3)

| Stage | File | Bottom line |
|---|---|---|
| 1. Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | Prices/lead/used condition correct, cash posts once; lease expiry/return unwired. |
| 2. Work enabled & compatibility | `stage-02-work-enabled-compatibility.md` | 150 hp check exists at activation but is skippable and bypassed by scheduler auto-dispatch; switch time only adds km. |
| 3. Best/worst field conditions | `stage-03-field-conditions.md` | Trafficability/moisture gates and weather wear multipliers live; depth-of-compaction read is a single scalar with no shank reach. |
| 4. Settings, depth, calibration | `stage-04-settings-depth-calibration.md` | No till depth/spacing seam anywhere; generic relief applied to every pass. |
| 5. Operation, capacity, refuel | `stage-05-operation-capacity-fuel.md` | Capacity caller-supplied (6 m/6 kph default), not catalog 3 m/draft/depth; phantom `refuel` tank on subsoiler. |
| 6. Wear, service, breakdown | `stage-06-wear-service-breakdown.md` | Wear/breakdown live; scheduled maintenance is an ungated full reset. |
| 7. Repair and parts | `stage-07-repair-parts.md` | Downtime/quote/ledger live; yard skill/crew gate skippable without `workerId`. |
| 8. Winter lay-up & cold start | `stage-08-lay-up-cold-start.md` | Lay-up charges and persists; cold-exposure/cold-start dead for an unfueled subsoiler. |
| 9. Crop-enterprise interaction | `stage-09-crop-interaction.md` | Till compaction reaches harvest grading/NAV; no drainage or rooting-depth effect. |
| 10. Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Engine-derived book, commission/transport/noise correct; leased-machine sale/auction guards dead. |
| 11. Failure modes & recovery | `stage-11-failures-recovery.md` | Most rejections specific and non-destructive; some enabling-tool notices unmapped. |
| 12. Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Invariants/NAV hold structurally; profitability not verifiable source-only. |

## Cross-cutting

- `findings-and-fixes.md` — ranked Critical/High/Medium/Low findings, each with exact fix symbol and positive/negative regression scenarios.
- `verification.md` — evidence-class register, gate coverage, and what was or was not re-probed.

Finding IDs referenced across stage docs: SUB-01 … SUB-14 (see `findings-and-fixes.md`).
