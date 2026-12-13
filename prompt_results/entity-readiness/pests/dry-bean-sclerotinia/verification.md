# Verification - dry bean sclerotinia

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- All claims source-verified; none runtime-probed.

## Independently re-derived prior claims

| Prior item | Re-derived | Current status |
|---|---|---|
| Sticky persisted pressure | Yes: `agronomy.ts:1934-1936`, `crop-zones.ts:1817-1828` | Open (DS-2, Medium) |
| 3,200¢/acre not charged | Yes: `agronomy.ts:773-815`, `crop-operations.ts:932-971` | Open (DS-3, Medium) |
| Sunflower window aliasing | Yes: `pests.ts:1237-1282`, `crop-completion-harvest.ts:1034-1044` | Open (DS-4, Low) |
| Harvest pest economics skipped at mature | No: `profileForCropState` honours `persistedProfileId` (`pests.ts:543`) and the harvest branch passes it (`crop-completion-harvest.ts:1232-1241`) | Resolved |
| Missing wetness = full wetness | Yes: `pests.ts:581-588` | Open (DS-5, Low) |

## New in this pass

- DS-1: the default zoned harvest path has no sclerotinia branch (`crop-zone-commit.ts:306-533`), while the whole-field path does (`crop-completion-harvest.ts:1029-1074`) and is skipped for zoned orders (`scheduler/index.ts:2599-2631`).
- DS-6: no beneficial targets the guild.

## Prompt premises re-checked

- "`crop-completion.ts#sclerotiniaDiseasePressure`": the symbol is in `pests.ts:569`, called from `crop-completion-harvest.ts:1049` (DS-5).
- "`pestLossBand` has no production caller": stale; `pestSettlementEconomics` consumes it (`pests.ts:730`).

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run: profitability, terminal state and second-season persistence unverified.
- Dispatcher schema parity asserted from registry source only.
