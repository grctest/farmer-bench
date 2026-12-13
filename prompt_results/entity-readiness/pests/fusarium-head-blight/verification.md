# Verification - fusarium head blight

## Method

- Source-only audit of `/workspace/farmer-bench` (shared context under `/workspace/board_game` is not involved).
- Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs read: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/` and `deferred/` not used for status.
- No `bun test`, no full check chain, no dispatcher probe, no live model provider. Runtime behaviour is **not re-probed**.
- Every claim is labelled source-verified, committed-artifact, runtime-probed or historical. No runtime claim is made.

## Evidence classes used

| Class | Where |
|---|---|
| source-verified | All findings and stage rows (file/symbol citations) |
| committed-artifact | `lat.md/` descriptions treated as design intent, not proof of current behaviour |
| runtime-probed | none |
| historical | prior-run ids reused for matching findings; status re-derived |

## Independent re-derivation

| Prior id | Independently re-derived in current source | Current status |
|---|---|---|
| FB-1 | Yes (`crop-completion-harvest.ts:973-979` vs `crop-zone-commit.ts:531-532`) | Open (Medium; zoned path is correct) |
| FB-2 | Yes (`pests.ts:1250-1282` has dry_bean/barley/potato only) | Open (Medium) |
| FB-3 | Yes (`crop-quality.ts:1968-1993`) | Open (Medium) |
| FB-4 | Prior item was the harvest-stage profile gate; `profileForCropState` honours `persistedProfileId` (`pests.ts:543`) and the harvest path passes it (`crop-completion-harvest.ts:1232-1241`) | Resolved, not re-reported |
| FB-5 | Yes (`observe-views.ts:4426`, `pests.ts:593`) | Open (Low) |
| NEW-01 | Yes (`crop-completion-harvest.ts:973-979`) | Open (Medium) |
| NEW-02..05 | New in this pass | Open (3 Medium, 1 Low) |

## Resolved premises from the prompt's implementation notes

- "All helpers advisory-only" is stale: `pestLossBand` has a settlement consumer through `pestSettlementEconomics` (`pests.ts:730`), `pestObservationAlerts` is wired (`observe-views.ts:4426`) and the resistance path is live (`agronomy.ts:620`, `spatial-nutrients-spray-health.ts:861`).
- V-04: alert crop value still falls back to a constant because the live call passes no catalog (FB-5), even though the settlement stamp uses `pestCropValueCentsPerAcre` (`crop-completion-harvest.ts:1284`).
- V-05: `pestSettledValueFactor` is applied only for non-disease profiles (`crop-completion-harvest.ts:1242-1250`); for fusarium the loss settles through `fusariumTimingAdjustment`.

## Environment limitations

None. No EIO was observed on the audited paths.

## What was not checked

- No fixed-seed 365-day run was executed, so profitability and terminal state are unverified.
- The dispatcher surface was not probed; exported-schema parity is asserted from the registry source only.
