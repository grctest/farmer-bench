# Verification - potato PVY / blackleg (provisional)

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- Every claim is source-verified; none is runtime-probed.

## Independently re-derived checks

| Claim | Evidence | Verdict |
|---|---|---|
| Two distinct provisional profiles | `pests.ts:442-472` | Confirmed |
| Late blight shadows them | Only from vegetative onward (`pests.ts:535-559`); PVY is first at emergence | Partly false (PP-4) |
| No persisted pressure channel | `pests.ts:544-546`, `crop-zones.ts:1931`, `agronomy.ts:1638-1650` | Confirmed (PP-1) |
| Advisory helpers honestly labelled | Scout card `advisoryOnly: true` (`field-work-advisory.ts:267`), forecast alert labels provisional (`observe-alerts.ts:2093`) | Partly: scout card lacks the provisional flag (PP-3) |
| Treatment cost charged | Only weed completions with a settled profile (`agronomy.ts:773-815`) | Not charged (PP-2) |
| Resistance generic | `agronomy.ts:620`, `spatial-nutrients-spray-health.ts:861` | Confirmed, not pest-specific |

## Prompt/source drifts noted

- The prompt cites the provisional-scope comment at `pests.ts:184-188`; the current comment is `pests.ts:437-441`.
- The prompt's `pestLossBand` "advisory-only" premise is stale: it has a settlement consumer through `pestSettlementEconomics` (`pests.ts:730`).

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run; no runtime evidence for advisory output values.
