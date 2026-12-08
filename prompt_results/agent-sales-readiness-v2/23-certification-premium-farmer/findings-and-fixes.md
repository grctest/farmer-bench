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
- **Re-verified:** `quotes.ts:322-328` still compares the stored `record.status`, while
  `activeCertifications` (`certifications.ts:206-215`) and the direct-channel gate
  (`logistics.ts:402-416`) use the effective status (source-verified). The inconsistency is
  real and confined to the read-only channel quote.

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
- **Re-verified:** the engine constant (`certifications.ts:29-41`) and the shipped catalog row
  (`catalog/data/certifications/certifications.json:33-60`) both have `transition_years: 0`,
  `premium_pct: 9`, `audit_probability_pct: 35`; `createCertificationApplication` sets
  `status: 'certified'` when `transitionDays === 0` (`certifications.ts:799-802`)
  (source-verified).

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
- **Re-verified:** `certifications.ts:1060-1074` still `continue`s on
  `certificationRecordsComplete(...)` before `certificationAuditFires(...)`; the audit draw is
  seeded from seed + application id + clock (source-verified).

## New findings (enhancement pass)

## NEW-01 - Only one sale outlet appends the transitional certification fallback

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/markets.ts:785-789` calls
  `certificationsWithTransitional(context?.catalog?.certifications.certifications ?? [])`;
  the other five resolvers pass the raw catalog list:
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:797-802`,
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:385-390`,
  `src/farmbench/tools/registry/logistics.ts:1810-1814`,
  `src/farmbench/tools/registry/market-channels.ts:1082-1084`, and
  `src/farmbench/tools/registry/markets-specialty.ts:1756-1759` (definitions from its caller).
- **Why it matters:** `certificationsWithTransitional` exists so the one-season
  `organic_transitional` profile is reachable when the catalog does not provide it
  (`certifications.ts:163-173`). Today the catalog does provide it
  (`catalog/data/certifications/certifications.json:33-60`), so the paths agree by luck; if that
  row is ever removed or renamed, the forage outlet keeps the premium while five outlets
  silently pay zero for the same certificate - a hidden divergence exactly of the kind F23-1
  describes.
- **Fix:** resolve the definitions once (e.g. a `certificationDefinitions(context)` helper that
  always applies `certificationsWithTransitional`) and use it at all six call sites.
- **Positive regression:** with the catalog row removed, every outlet still resolves
  `organic_transitional` identically.
- **Negative regression:** with the catalog row present, no outlet duplicates the definition
  (premium still paid exactly once).

## Enhancement pass summary

| ID | Disposition | Severity |
|---|---|---|
| F23-1 | Confirmed | Low |
| F23-2 | Confirmed | Low |
| F23-3 | Confirmed | Low |
| NEW-01 | New - transitional fallback applied at one outlet only | Low |

Non-finding correction: the "five public sale outlets" count is incomplete - there are six
`resolveCertificationSale` call sites (the forage sale at `markets.ts:785` was missed), and the
premium is multiplied into five outlet prices (the same forage price at `markets.ts:798` in
addition to the four listed in stage 4).

Counts: 3 confirmed, 0 corrected, 0 invalidated, 1 new. No Critical/High/Medium finding.
