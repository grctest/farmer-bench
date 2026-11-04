import { exportToolSchemas } from '../src/farmbench/tools/registry.ts';

const schemas = exportToolSchemas();
const output = JSON.stringify(schemas, null, 2);
await Bun.write('docs/reference/tools.json', `${output}\n`);
console.log(
  `Wrote ${schemas.length} tool schemas to docs/reference/tools.json`,
);
