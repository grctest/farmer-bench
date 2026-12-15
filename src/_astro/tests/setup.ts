// Tests want React's development build, where `act` exists. The shell that
// runs the suite may export NODE_ENV=production, so choose it before any React
// module loads (preloaded from bunfig.toml).
process.env['NODE_ENV'] = 'development';
