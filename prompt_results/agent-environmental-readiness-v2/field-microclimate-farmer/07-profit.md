# Stage 7 - Profit

## Assessment

- Microclimate differences are consequential: a frost pocket can kill a stand, elevation changes temperature and rain, hail risk changes damage, and drydown rate changes moisture discounts and harvest timing. All settle through quality/yield and moisture pricing (source-verified stages 3-6).
- The agent's edge is scheduling: harvest the dry fields first, protect the frost pockets, scout the hail-exposed. The data needed is mostly published per field.
- No fixed-seed 365-day run was executed. The reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) and the prompt's caveat notes the profile-aware cell helper is advisory; committed-artifact.

## Assessment of the edge

The differentiation is real and mostly legible. The main structural gap is that the grid's default cell weather ignores the profile while the field weather applies it - two spatial resolutions of the same weather disagreeing about the microclimate.
