# Stage 7 — Channel access

**Question:** confirm decertification closes premium channels, not merely
relabels them.

## What the source shows

- Premium payment is computed per outlet from `resolveCertificationSale`, which
  returns 0 for a suspended/expired claim (status filter in
  `#activeCertifications` plus `fraudCaught` zeroing).
- `certificationOutletMatches` gates `local_csa`-style programs by the outlet's
  declared `requires_certification` value, so a mismatched channel gets no
  premium; livestock-product premiums are withheld at non-processor outlets.
- The sale itself is not blocked by decertification unless the channel requires
  certification; in that case the channel's own `requires_certification` gate
  refuses or withholds. A suspended claim cannot be laundered by switching to
  another premium channel because every channel calls the same resolver.
- `#certificationCoversCrop` bounds coverage to the definition's crop ids.

## Verdict

**Works.** Premium access closes across channels; the underlying commodity sale may still proceed at the uncertified price, which is correct.

## Evidence

Source-verified: `engine/certifications.ts#resolveCertificationSale`,
`#certificationOutletMatches`, `#certificationCoversCrop`.
