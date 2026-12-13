# Stage 10: Interaction with the crop enterprise

Verdict: **Partial**, with finding **BEET-01** (the co-op contract is not a hard gate).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Lift | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`: yield × quality, tare/breakage, lot mint (`:1295`). |
| Lifter scope | A sugar-beet lift without a beet/lifter machine prices the published 6% tare/breakage base (`crop-completion-harvest.ts:1142-1155`); this set is `lifterScoped`, so it avoids that penalty. The defoliator half has no separate work-order kind; its effect is folded into the lift. |
| Beet quality | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` (`:320-352`): sugar 11-21% (base 16.5) from quality, N, delay; tare 4-20% (base 6) from water and delay; grade and 0.75-1.2 value factor (`SUGAR_BEET_QUALITY_BANDS`). |
| Contract gate | The marketing path prices unsigned sugar beet at the published 0.8× spot fallback rather than refusing (`src/farmbench/engine/market-sale-paths.ts:655-658`). No hard no-contract refusal exists at lift or settlement. |
| Co-op contracts | `src/farmbench/engine/coop-system.ts` and contract tools exist for co-op relationships; beet sales do not require one. |
| Clamp | Storage tools set 10-30 day holds with `clampCondition`/frost protection (`tools/registry/storage.ts:278-370`, `:2798`); Night quality decay consumes them (`crop-quality.ts:1440-1450`, `:266-300`); frost loss capped at 5%. |
| Observation | `get_field_status` sugar/tare forecast, clamp days and frost protection (`observe.ts:452`), market prices. |
| Persisted state | Lot sugar/tare/value factor, `clampCondition`, storability; field stand. |
| Ledger / NAV | Lot value at sale; clamp protection cost posts once; frost/rot losses reduce value. |
| Evidence class | source-verified. |

## Assessment

The lift and clamp are consequential: sugar and tare are computed from persisted quality, N, water and delay; the clamp hold and protection change quality over nights; frost damages an unprotected clamp; and the lot carries the result into settlement. The lifter scope avoids the non-lifter tare penalty.

The gap is the marketing gate. The brief says sugar beet is co-op-contract-only and requires the contract before lifting and settlement, but the source deliberately allows an unsigned beet sale at 0.8× rather than refusing. The agent is therefore not forced into the contract path, and the "contract" is a price factor, not a gate.

## Gaps

- **BEET-01** (Medium): make the co-op contract a hard gate (or document it as a price factor everywhere).
- Note: `sugarBeetQuality` does not take stone load; stone enters via the shared root dock/quality path. Not double-counted as a separate finding.
