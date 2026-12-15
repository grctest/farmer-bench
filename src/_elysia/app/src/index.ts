import { runServeCommand } from './serve.ts';

// @lat: [[operator-dashboard#Server entry and HTTP#Module barrel]]
const server = await runServeCommand(process.argv.slice(2));
if (server === undefined) process.exit(0);
