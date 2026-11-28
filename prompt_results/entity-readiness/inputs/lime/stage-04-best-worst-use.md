# Stage 04 — Best and worst use (lime)

**Intent.** Correct rate/timing raises pH/quality; stale or over-applied lime gives no immediate sufficiency credit.

| Gate | Current source | Result |
|---|---|---|
| Good use | sufficient incorporated rate -> pH toward 6.8 -> `phQualityFactor` approaches 1 | Pass |
| Worst use | surface pass only 30% now; over-rate blocked at 10 t/ac; pH capped at 8.5 (no infinite credit) | Pass |
| Stale credit | pending incorporation stays pending until a tillage pass (`crop-operations.ts` 1468+) | Pass |

**Evidence matrix:** pH curve [source-verified Pass]; 30% surface + pending [source-verified Pass]; rate ceiling [source-verified Pass]; pH cap [source-verified Pass].

**Findings:** none (stale F-I2 removed as inapplicable). **Regression:** + incorporated lime lifts quality factor; - surface/no-tillage gives only partial credit; >10 t/ac rejected.
