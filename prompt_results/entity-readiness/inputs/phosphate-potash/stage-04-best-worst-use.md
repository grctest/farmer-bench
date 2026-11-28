# Stage 04 — Best and worst use (P2O5/K2O)

**Intent.** Correct rate/timing improves sufficiency; over-application produces observable runoff penalty above P 12 / K 90 kg/ha.

| Gate | Current source | Result |
|---|---|---|
| Good use | valid rate/window -> soil P/K pools rise -> sufficiency | Pass |
| Bad use | `phosphorusPotassiumRunoffKgHa` (soil.ts 1251-1282) losses above P 12 / K 90 kg/ha scaled by transport, slope, cover; live nightly caller `agronomy-field-weather.ts` 302 | Pass |
| Expiry bypass | `expiredOverride:true` clears block | F-I1 |
| Rate ceiling | no published maximum | F-I2 |

**Evidence matrix:** runoff thresholds [source-verified Pass]; live caller [source-verified Pass]; expiry override [source-verified F-I1]; no ceiling [source-verified F-I2].

**Findings:** F-I1 (High), F-I2 (Medium). **Regression:** + high-P field loses material on heavy rain; low-test field keeps zero; - expired/forged rate rejected.
