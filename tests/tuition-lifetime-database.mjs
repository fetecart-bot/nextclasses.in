// Uses a disposable, in-memory PostgreSQL engine; never reads production credentials.
// Install @electric-sql/pglite separately or set PGLITE_MODULE to its module file URL.
import fs from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db=new PGlite();
try {
 await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
 const schema=(await fs.readFile('supabase/schema.sql','utf8')).replace('create extension if not exists pgcrypto;','');
 await db.exec(schema); // gen_random_uuid is built in; no extension is needed by the test engine.
 for(const file of ['supabase/trial-access.sql','supabase/tuition-monthly.sql','supabase/tuition-lifetime.sql'])await db.exec(await fs.readFile(file,'utf8'));
 // Re-applying the release migration must be safe before any live deployment.
 await db.exec(await fs.readFile('supabase/tuition-lifetime.sql','utf8'));
 const result=await db.exec(await fs.readFile('tests/tuition-lifetime-database-check.sql','utf8'));
 console.log(result.at(-1).rows[0].result);
 const remaining=await db.query('select count(*)::integer as n from public.students');
 if(remaining.rows[0].n!==0)throw Error('Disposable fixtures were not rolled back');
 console.log('PASS: migration applied twice; no student fixtures remain. No production connections, emails or charges.');
} finally {await db.close();}
