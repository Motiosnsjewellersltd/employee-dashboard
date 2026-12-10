const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
require('@next/env').loadEnvConfig(root);
const connection = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connection) {
  console.error('Database connection is missing. Set DIRECT_URL or DATABASE_URL in your local .env, or run prisma/recruitment-application-numbers.sql in your database SQL editor and use --schema-applied.');
  process.exit(1);
}
// Keep credentials in the child environment, never in command arguments or output.
const schema = fs.readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8').replace(/url\s*=\s*env\("DATABASE_URL"\)/, 'url = env("RECRUITMENT_SCHEMA_URL")').replace(/directUrl\s*=\s*env\("DIRECT_URL"\)/, 'directUrl = env("RECRUITMENT_SCHEMA_URL")');
const temp = path.join(root, 'prisma', '.recruitment-number-connection.prisma');
try {
  fs.writeFileSync(temp, schema, { mode: 0o600 });
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'db', 'execute', '--schema', temp, '--file', path.join(root, 'prisma/recruitment-application-numbers.sql')], { cwd: root, env: { ...process.env, RECRUITMENT_SCHEMA_URL: connection }, encoding: 'utf8' });
  if (result.status !== 0) {
    console.error('Recruitment application numbers could not be prepared. Check your database connection and SQL permissions. No reset or seed was run.');
    process.exitCode = 1;
  } else console.log('Recruitment application numbers prepared. Existing employee data and request keys were preserved.');
} finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
