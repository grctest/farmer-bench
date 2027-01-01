/** Probe: a no-rig farm books spraying and fulfils it through spray_field; Night settles. */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../../../src/farmbench/engine/clock.ts';
import { settleDueContractorBookings } from '../../../../../src/farmbench/engine/coop-system.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
let state = buildStartingState(catalog);
state = {
  ...state,
  machinery: {
    ...state.machinery,
    machines: state.machinery.machines.filter(
      (machine) => !String(machine.equipmentId ?? machine.machineId).includes('spray'),
    ),
  },
  inventory: [
    ...state.inventory,
    { id: 'L-PROBE-HERB', productId: 'herbicide-broadleaf', quantity: 1000, unit: 'L', valueCents: 100000 },
  ],
};
const field = state.fields.find((candidate) => candidate.energyUse === undefined);
if (field === undefined) throw new Error('no hireable field');
const ctx = { catalog, seed: 'probe-f0' };
const hire = findTool('hire_contractor');
const spray = findTool('spray_field');
if (hire === undefined || spray === undefined) throw new Error('missing tool');
const startDay = state.clock.day + 2;
const booked = hire.invoke(state, { service: 'spraying', fieldId: field.id, acres: 10, bookOnly: true, startDay }, ctx);
console.log('book', booked.code, JSON.stringify(booked.data).slice(0, 200));
if (booked.code !== 'OK') process.exit(1);
const bookingId = (booked.data as { bookingId: string }).bookingId;
const inWindow = {
  ...booked.state,
  clock: clockAtTick((state.clock.yearIndex * 365 + startDay - 1) * 4 + PHASES.indexOf('morning')),
};
const sprayed = spray.invoke(inWindow, { fieldId: field.id, productId: 'herbicide-broadleaf', rateLPerAc: 1, bookingId }, ctx);
console.log('spray', sprayed.code, JSON.stringify(sprayed.data).slice(0, 300));
const night = clockAtTick((state.clock.yearIndex * 365 + startDay - 1) * 4 + PHASES.indexOf('night'));
const settled = settleDueContractorBookings(sprayed.state, night);
console.log('settled', settled.notices.some((n) => n.id.includes(bookingId) && n.code === 'CONTRACTOR_BOOKING_SETTLED'),
  'forfeited', settled.notices.some((n) => n.code === 'CONTRACTOR_BOOKING_FORFEITED'));
