# Findings and fixes - 23 certification premium

No Critical, High or Medium findings. The premium is applied at settlement, the audit suspends
the claim, and decertification closes gated channels.

## F23-1 - Channel quote gate reads the stored status label, not effective status

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/quotes.ts:322-328` (`record.status === 'certified'`)
  vs `src/farmbench/engine/certifications.ts:104-135` (`certificationStatusFromState`).
- **Why it matters:** a certificate past `expiresAt` can still display `gateSatisfied: true` in
  the channel quote if the stored label was never rewritten, while the sale premium resolver
  uses the effective status. The quote and the settlement can disagree.
- **Fix:** use `certificationStatusFromState(record, clock) === 'certified'` in the quote gate.
- **Positive regression:** an expired certificate shows `gateSatisfied: false` in the quote and
  pays zero premium at sale.
- **Negative regression:** an active certificate shows true and pays the premium exactly once.

## F23-2 - Transitional organic is certified with zero transition years

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/certifications.ts:29-41`, `:793-809`.
- **Why it matters:** the name "Transitional Organic" implies a waiting period, but
  `transition_years: 0` means immediate certification and premium. This is documented as an
  intentional one-season profile, but an agent may mis-model the cost/benefit.
- **Fix:** keep the mechanic, rename to make the zero-transition explicit, or expose
  `transitionYears` in the application result (it already is at
  `registry/certification.ts:232`).
- **Positive regression:** the application result states `transitionYears: 0` and the premium is
  available the same day.
- **Negative regression:** a definition with `transition_years > 0` stays `applying` and pays no premium until its boundary.

## F23-3 - Audit only fires when records are incomplete

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/certifications.ts:1060-1074`.
- **Why it matters:** a false claim backed by complete-looking records is never audited; the
  "allow, log, price" design is stated in the file header (`:1-9`) but an agent expecting a random
  audit of every claim may overinvest in records.
- **Fix:** document the conditional audit in `lat.md`, or add a low-probability audit even when records are complete.
- **Positive regression:** a claim with incomplete records can be suspended and blamed in the sale result.
- **Negative regression:** a claim with complete records is not suspended for missing evidence.
