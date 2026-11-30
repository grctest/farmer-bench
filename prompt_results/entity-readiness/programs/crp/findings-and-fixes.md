# Findings and fixes — CRP conservation reserve (`crp`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Audit resolved items hold: `crpEnrollmentEffects` has a production caller in `tools/registry/leases.ts:1809`; CRP cash posts once at Night under the calibrated band (`finance/transfers-night.ts`), `apply_grant` CRP `UNSUPPORTED` routing with `enrollingTool` is intentional, and `get_programs` publishes the CRP payment day for enrolled state.

## Open findings

### CR-01 — Medium — Enrollment quote uses a provisional rate, not the calibrated Night rate

source-verified. The enrollment readout can quote a provisional CRP rate while `transfers-night.ts` posts from the calibrated band/cap.

**Fix:** Source the quote from the same calibrated constant used by Night settlement in `engine/programs.ts#crpEnrollmentEffects`.

**Positive regression:** Quoted annual payment equals the Night-posted amount for an enrolled parcel.  
**Negative regression:** A caller-supplied rate cannot change the posted cash or the readout.

### CR-02 — Medium — No FSA-style acreage/deadline gates on CRP enrollment

source-verified. `enroll_crp` mutates `programsState.applications` and stamps a lease restriction, but lacks the acreage-report and signup-deadline gates enforced for FSA programs.

**Fix:** Reuse the FSA acreage/deadline gate in `engine/programs.ts` for CRP enrollment.

**Positive regression:** An eligible field with filed acreage inside the window enrolls and posts once.  
**Negative regression:** A missing acreage report or late signup is refused without mutating state.

### CR-03 — Medium — Unknown catalog parcel passes the eligibility feature gate

source-verified. Eligibility does not require the field to resolve to a catalog parcel.

**Fix:** Require a catalog-backed parcel id in the CRP eligibility feature gate.

**Positive regression:** A known parcel enrolls; an unknown id is refused.  
**Negative regression:** A forged parcel id cannot create a lease restriction or receivable.

### CR-04 — Low — CRP read-out is conditional and omits the once-guard

source-verified. `get_programs` publishes the payment day only for enrolled state and does not expose the `crp_paid:<year>` once-guard marker.

**Fix:** Publish the once-guard marker and a stable read-out in `get_programs`.

**Positive regression:** After Night posting the read-out shows the paid marker for that year.  
**Negative regression:** A replay cannot double-post; the marker is unchanged.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — CRP enrollment effects, lease conservation restriction, calibrated once-only Night cash and payment-day readout are live; provisional rate, acreage/deadline, unknown-parcel and once-guard readout gaps remain.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
