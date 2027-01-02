import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const state = run.state;
const field = state.fields[0];
const dry = {
  ...state,
  fields: state.fields.map((c) => c.id === field.id ? { ...c, soil: { ...c.soil, waterMm: c.soil.fieldCapacityMm * 0.4 } } : c),
};
const session = createSession({ ...run, state: dry });
const res = await invokeTool(session, 'schedule_irrigation', { fieldId: field.id, soilMoistureMm: 40 });
console.log(res.code, JSON.stringify(res.data).slice(0, 500));
