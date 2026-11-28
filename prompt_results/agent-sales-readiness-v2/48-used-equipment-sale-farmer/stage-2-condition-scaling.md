# Stage 2 — Condition scaling

`fullConditionValueCents` and `resaleValueAtCondition` are live at settlement, but the condition-write path uses a different basis from the opening fleet's stamped resale.

**Works `[SV]`.** `assetFullConditionValueCents` (`engine/machinery.ts:386`) prefers the stamped `fullConditionValueCents`, falling back to `resaleValueCents*100/condition`. `resaleValueAtCondition` (`:400-412`) scales that basis by condition. `machineSaleQuoteCents` (`:1511`) → `realisticResaleValueCents` (`:477-492`) → `resaleValueAtCondition` (`:484`) with hours/age/haircut. Seed-1 `sell_machine` of `planter_8row` (condition 65, full 1,538,462, null hours) produced gross 750,000 = 1,000,000 condition-scaled × 0.75 haircut — condition moved the quote `[RP]`.

**Broken `[SV][RP]`.** `withRecomputedResale` (`machinery.ts:453-466`) writes `resaleValueCents = realisticResaleValueCents(...)`, while opening-fleet machines carry a condition-only `resaleValueCents` (1,800,000 for the utility tractor where full×condition = 1,800,000). Repairing that tractor to condition 90 rewrote resale to 467,308 — a 1,332,692 drop — while `repairValueGainCents` (`:896-909`) reported +129,808 because it compared two *hypothetical* realistic values instead of the actual pre-state field.

**Fix.** Stamp opening-fleet `fullConditionValueCents` and `resaleValueCents` on one basis, and compute `repairValueGainCents` from the machine's persisted `resaleValueCents` before the write.
