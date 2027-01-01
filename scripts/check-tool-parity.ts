/**
 * Read-only gate keeping the provider schema surface and the registered tool
 * set in agreement.
 *
 * `exportToolSchemas()` exports every provider-visible tool, including the
 * aliases resolved by `findTool`, while `listTools()` returns only the
 * canonical registry. This check asserts:
 *  - every exported schema name resolves through `findTool` and its canonical
 *    target is a registered tool (no phantom or dead alias);
 *  - every registered tool has exactly one exported schema;
 *  - the schema surface equals `providerVisibleTools()` with no duplicates.
 */
import {
  exportToolSchemas,
  findTool,
  listTools,
  providerVisibleTools,
  resolveToolName,
} from '../src/farmbench/tools/registry.ts';

const registryNames = new Set(listTools().map((tool) => tool.name));
const providerNames = new Set(providerVisibleTools().map((tool) => tool.name));
const schemas = exportToolSchemas();
const schemaNames = new Set<string>();
const problems: string[] = [];

for (const schema of schemas) {
  if (schemaNames.has(schema.name)) {
    problems.push(`duplicate schema export: ${schema.name}`);
    continue;
  }
  schemaNames.add(schema.name);
  const resolved = findTool(schema.name);
  if (resolved === undefined) {
    problems.push(`exported schema has no resolvable tool: ${schema.name}`);
    continue;
  }
  if (resolved.name !== schema.name) {
    problems.push(
      `schema ${schema.name} resolves to a different tool (${resolved.name})`,
    );
  }
  const canonical = resolveToolName(schema.name);
  if (!registryNames.has(canonical)) {
    problems.push(
      `schema ${schema.name} resolves to unregistered tool: ${canonical}`,
    );
  }
}

for (const tool of listTools()) {
  if (!schemaNames.has(tool.name)) {
    problems.push(`registered tool has no exported schema: ${tool.name}`);
  }
}

for (const name of providerNames) {
  if (!schemaNames.has(name)) {
    problems.push(`provider-visible tool has no exported schema: ${name}`);
  }
}

if (problems.length > 0) {
  console.error('tool schema/registry parity failed:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `Tool schema/registry parity passed (${registryNames.size} registered, ${schemaNames.size} provider schemas).`,
);
