// Read-only check: which of the batch's logins exist, and which employees look duplicated.
// Usage: node scripts/check-hrm-users.mjs <storage-state.json>
// The storage state comes from: npx playwright codegen --save-storage=<file> <HRM url>  (sign in, then close)

import { request } from '@playwright/test';

const BASE = process.env.HRM_URL ?? 'https://qtpsudhakar-vibetestq-hrm.up.railway.app';
const API = `${BASE}/web/index.php/api/v2`;
const state = process.argv[2];
if (!state) { console.error('Pass the storage-state file.'); process.exit(1); }

const USERNAMES = ['ameya', 'aarti', 'pranav', 'avinash', 'sonali', 'gautam', 'hemasekhar', 'nivetha',
  'usha', 'abinaya', 'nagabhushanam', 'khushboo', 'anisha', 'preethi', 'raviteja', 'maheswari',
  'pavithra', 'swapnil', 'pranit'];
const DUP_SEARCH = ['Ameya', 'Dighe', 'Aarti', 'Sawant', 'Ravi', 'Dendukuri'];

const ctx = await request.newContext({ storageState: state });
const get = async (path) => {
  const res = await ctx.get(`${API}${path}`);
  if (!res.ok()) throw new Error(`GET ${path} -> ${res.status()} (session expired or not signed in?)`);
  return (await res.json()).data;
};

try {
  const users = [];
  for (const u of USERNAMES) {
    const found = (await get(`/admin/users?limit=50&username=${u}`)).find((x) => x.userName === u);
    users.push(found
      ? { username: u, exists: 'YES', role: found.userRole?.name, status: found.status ? 'Enabled' : 'Disabled',
          employee: `${found.employee?.firstName ?? ''} ${found.employee?.lastName ?? ''} (#${found.employee?.empNumber})` }
      : { username: u, exists: 'NO', role: '', status: '', employee: '' });
  }
  console.log('\nLogins:');
  console.table(users);
  console.log(`${users.filter((u) => u.exists === 'YES').length} of ${users.length} logins exist.`);

  const emps = new Map();
  for (const term of DUP_SEARCH) {
    for (const e of await get(`/pim/employees?limit=50&nameOrId=${term}&includeEmployees=currentAndPast`)) {
      emps.set(e.empNumber, { empNumber: e.empNumber, first: e.firstName, middle: e.middleName, last: e.lastName,
        past: e.terminationId ? 'yes' : '' });
    }
  }
  console.log('\nEmployees matching Ameya / Dighe / Aarti / Sawant / Ravi / Dendukuri:');
  console.table([...emps.values()].sort((a, b) => a.empNumber - b.empNumber));
} finally {
  await ctx.dispose();
}
