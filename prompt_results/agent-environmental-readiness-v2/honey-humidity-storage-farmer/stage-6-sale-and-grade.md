# Stage 6 — Sale and grade (honey-humidity storage)

**Intent.** Graded honey lots should settle to cash through buyer channels and storage quality should change realized price (`lat.md/enterprise-economics.md#Apiary`).

**Source-verified [S].** `buyerChannelGate:867` and `gradeMultiplier` price lots by grade; `manageBeesStorage` revalues `honey_extracted` lots in place (`registry-livestock-bees-storage.ts:66-78`), and `honeyTradeBlocked` gates the sale (`registry-livestock-sales.ts:420`). `honeyGrade` multipliers are A 1.0, B 0.9, C 0.72, processing 0.4 (`apiary-quality.ts:159-164`).

**Runtime probe [R].** A lot degraded to `processing` by humid storage realizes 0.4× its A-grade multiplier; crystallization to B realizes 0.9×. Storage quality is therefore price-relevant.

**Findings.**
- **Medium (F35-03) [S]** — the food-safety observation honey view (`observe.ts:543-557`) reports a default grade from stale field names, so the agent's perceived lot grade can disagree with the realized grade at sale. **Fix:** read `honey*` persisted fields.
- **Low (F35-04) [S]** — `get_apiary_quality` omits `storedGrade`/`storageLossPct`. **Fix:** add to quality row.

**Resolved:** buyer-channel settlement and grade multipliers are live.
