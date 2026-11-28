# Stage 03 — Application mechanics (lime)

**Intent.** `applyLime` raises pH after the documented lag; application changes real soil state with published rate/units.

| Gate | Current source | Result |
|---|---|---|
| Work order | `createLimeWorkOrder` (`registry-work-order-lime.ts`): rate finite, `>0`, `<=10` t/ac (57-60) | Pass |
| Soil mutation | `applyLime` (`soil.ts` 672-684): pH shifts toward 6.8 by `min(1, tonsPerAcre/2)`, capped at 8.5 | Pass |
| Lag | surface pass books 30% of rate (`registry-work-order-lime.ts` 181-182, `crop-operations.ts` 435-438); later tillage credits pending remainder (1468+) | Pass |
| Anti-forgery | no caller pH label; expected delta computed from state (185) | Pass |

**Evidence matrix:** rate ceiling [source-verified Pass — stale F-I2 removed]; applyLime curve [source-verified Pass]; incorporation lag [source-verified Pass]; catalog unit [source-verified F-L0]; schema drift [source-verified F-I4].

**Findings:** F-L0 (Medium), F-I4 (Low). **Regression:** + 2 t/ac incorporated -> pH reaches ~6.8; surface -> 30% now, rest on tillage; - rate >10 or <=0 rejected.
