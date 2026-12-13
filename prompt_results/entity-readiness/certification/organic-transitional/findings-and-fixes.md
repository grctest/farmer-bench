# Transitional organic - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior ids are preserved where the independently re-derived finding matches.

---

## CF-01 - Two authorities for the transitional organic profile (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:29-41` (`crop_ids: ['*']`) and `:175-184`; catalog row in `src/farmbench/catalog/data/certifications/certifications.json`.
- **Why it matters:** the engine constant and the catalog row disagree on crop coverage. The catalog shadows the constant today, so it is a dead fallback, but it can revive as a `'*'` definition.
- **Exact fix:** delete the constant and require the catalog row, or derive it from the catalog.
- **Positive regression:** `certificationCoversCrop` agrees whichever authority is used.
- **Negative regression:** an unsupported crop is rejected either way.

---

## OT-1 - Premium proration mixes acres with sale units, collapsing the 9% (High)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:269-274` (`premium_pct * min(1, acres / saleUnits)`); callers pass product quantity (`markets-tool-sell-spot.ts:398`, `markets.ts:850`, `logistics.ts:1855`, `market-channels.ts:1182`, `markets-specialty.ts:1774`, `registry-livestock-sales.ts:925`).
- **Why it matters:** units are acres vs bu/lb/kg/head. 160 acres over a 5,000 bu sale pays 0.29% instead of 9%, while splitting the same lot into 160-unit sales restores the full rate - an economically exploitable and materially misleading premium.
- **Exact fix:** use a dimensionally coherent basis in `certificationPremiumPct` (enrolled share of cropped acres, expected production `acres * yield`, or an acre-share cap), once, not per outlet.
- **Positive regression:** every outlet pays the same documented rate for 160 certified acres selling 5,000 bu.
- **Negative regression:** uncertified, suspended or record-incomplete claims pay 0, and a 1-acre enrolment selling 5,000 bu does not receive the full 9%.

---

## OT-2 - Outlet eligibility enforced only for `local_csa` (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:254-262`, `:1005-1013`, `certificationOutletMatches` `:523-530`.
- **Why it matters:** the prompt's contract expects the premium only at eligible outlets; organic_transitional pays at every buyer regardless of the channel's declared certification requirement.
- **Exact fix:** apply the channel requirement for every definition with an outlet scope, or document organic as channel-neutral.
- **Positive regression:** a channel requiring a different certification pays no transitional premium.
- **Negative regression:** an unrestricted elevator sale still pays it.

---

## OT-3 - Premium is crop-wide, not tied to the enrolled acres or lot provenance (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:233-277` (crop id + active application only); sale callers pass no field/lot provenance.
- **Why it matters:** a lot grown outside the enrolled acres earns the premium; the acres only scale it. With OT-1 fixed by acre-share, this would let non-enrolled production collect the enrolled share.
- **Exact fix:** thread the lot's field/planting provenance into `resolveCertificationSale` and require it to fall inside the enrolled acres.
- **Positive regression:** a lot from a non-enrolled field pays no premium.
- **Negative regression:** an enrolled-field lot pays unchanged.

---

## OT-4 - Certified applications never expire or renew (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:791-827` (no `expiresAt` written); expiry support at `:94-99` is dead state.
- **Why it matters:** there is no missed-deadline failure mode or annual renewal, so the 2-record duty has no deadline and an application stays certified forever.
- **Exact fix:** set `expiresAt` at enrolment and renew on complete records, or document perpetual status.
- **Positive regression:** a certified application expires after its term and shows `expired` until renewed.
- **Negative regression:** an in-term application stays certified.

---

## OT-5 - Record-count readouts diverge after the first year (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:280-295` vs the gate `:533-564`; `observe-views.ts:1195` uses `annual_record_requirement`.
- **Why it matters:** in year 1 the gate needs 4 records (2 per year across two years) while the sales view still says 2; `get_certifications` says 4. The agent sees two expected counts.
- **Exact fix:** use `certificationExpectedRecords` in the sales view (and fix ORG-1's underlying formula for multi-year transitions).
- **Positive regression:** both readouts show the gate's count in every year.
- **Negative regression:** year 0 stays at 2.

---

## Summary

| Finding | Severity |
|---|---|
| CF-01 | Low |
| OT-1 | High |
| OT-2 | Low |
| OT-3 | Low |
| OT-4 | Low |
| OT-5 | Low |

Counts: 0 Critical, 1 High, 0 Medium, 5 Low. Runtime was not re-probed.
