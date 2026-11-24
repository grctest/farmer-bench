# Stage 5 — Ecosystem credits (v4)

**Works.** Enrollment, verification, settlement and permanence clawback all mutate state. **Fixed since v3 (CE-4):** the live `verify_ecosystem_credits` tool now calls `verifyEcosystemCreditsFromState` (`src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool:1410,1444`), which requires valid evidence, checks field practice eligibility, and issues exactly **one** year of credits via `verifyEcosystemCreditsForYear` (`src/farmbench/engine/ecosystem-markets.ts:296-325,332-382`). The five-year windfall from `verifyEcosystemCredits` (`:243-280`, now off the live path) is gone. Clawback on cancellation and Night expiry remain wired.

**Residual.** `get_ecosystem_markets` still exposes `navCents` only, hiding pending clawback liability (NEW-16). No re-probe of the settlement figures was run in v4.

**Fix.** Add `pendingClawbackCents` per record derived from `ecosystemPermanenceClawback` with current `yearsHeld`.
