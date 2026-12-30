/**
 * Partial-enrolment probe for the hunting-lease-easement audit.
 *
 * Enrols 39 of 40 acres in a conservation easement and then books a 40-acre
 * planting order, to check whether the committed acres are removed from
 * cropping.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);

function log(label: string, payload: Record<string, unknown>): void {
  console.log(JSON.stringify({ label, ...payload }));
}

await invokeTool(session, 'buy_land', { parcelId: 'home_place_40' });
const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: 'F-001',
  kind: 'conservation_easement',
  acres: 39,
});
log('partial enrollment 39/40 acres', {
  code: enrolled.code,
  amountCents: (enrolled.data as Record<string, unknown>)['amountCents'],
  fieldEnterpriseUse: session.run.state.fields[0]?.enterpriseUse ?? null,
  fieldEnrolledAcres: session.run.state.fields[0]?.enrolledAcres ?? null,
  statusEnrolledAcresByField: (
    (enrolled.data as Record<string, unknown>)['enrolledAcresByField'] as
      | readonly Record<string, unknown>[]
      | undefined
  )?.[0],
});

const plant = await invokeTool(session, 'plant_field', {
  fieldId: 'F-001',
  cropId: 'corn',
  acres: 40,
  seed_units: 400_000,
  frostOverride: true,
});
log('plant 40 acres on a 39-acre easement', {
  code: plant.code,
  data: plant.data,
});
