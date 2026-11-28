# Stage 5 — Permanence and expiry

**Verdict: works — both helpers have live callers.** This is the key source check: clawback and expiry are not paper-only. **[source-verified]**

**Design intent.** `lat.md/marketing-channels.md#Ecosystem markets` expects permanence reversals and contract expiry to settle; the prompt explicitly asks for live callers.

**Current source trace.**
- Clawback: `ecosystem-markets.ts#ecosystemPermanenceClawback` (586+) returns a bounded `clawbackCents`, status and reason; called by `#cancelEcosystemEnrollmentRecord:412+`, which has a live tool caller `tools/registry/programs.ts:940`.
- Expiry: `#expireEcosystemRecords:449+` flips records to `expired`; `#expireEcosystemRecordsForState:477+` additionally auto-settles verified records at their engine-derived quote via `postLedgerEntry` and stamps note `'credits settled'`. **[source-verified]**
- **Live Night caller:** `engine/compliance.ts:12,250` invokes `expireEcosystemRecordsForState(state, clock)` in the Night/compliance sweep, so expiry and settlement run daily without an explicit agent call.
- Manual settlement: `tools/registry/advanced-systems.ts#settle_ecosystem_credits` guards `NOT_VERIFIED`/`ALREADY_SETTLED`/`NOTHING_TO_SETTLE` and posts payment. **[source-verified]**

**Runtime probe.** `ecosystemRecordExpired({endsYearIndex:0,endsDay:365},0,365)=true`. **[runtime-probed]**

**What works / gaps.** Clawback and expiry are reachable and settled; no paper-only seam remains. An optional consistency guard could assert the settlement quote equals `ecosystemCreditPaymentCents(program, creditsIssued)` before posting.

**Fix.** None required.
