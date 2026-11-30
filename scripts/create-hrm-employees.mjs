// Creates OrangeHRM employees and their login accounts for the batch in PEOPLE.
//
// Run (PowerShell):
//   $env:HRM_ADMIN_USER = 'testadmin'; $env:HRM_ADMIN_PASSWORD = '<admin password>'
//   node scripts/create-hrm-employees.mjs              # creates everything
//   $env:DRY_RUN = '1'; node scripts/create-hrm-employees.mjs   # only shows what it would do
//
// Optional: $env:HRM_USER_ROLE = 'Admin' (default 'ESS').
// Safe to re-run: existing employees (same full name) and existing usernames are skipped.

import { chromium } from '@playwright/test';

const BASE = process.env.HRM_URL ?? 'https://qtpsudhakar-vibetestq-hrm.up.railway.app';
const API = `${BASE}/web/index.php/api/v2`;
const ROLE_IDS = { Admin: 1, ESS: 2 };
const ROLE = process.env.HRM_USER_ROLE ?? 'ESS';
const DRY_RUN = process.env.DRY_RUN === '1';

const PEOPLE = [
  ['Ameya', 'Ajay', 'Dighe'],
  ['Aarti', 'Anushil', 'Sawant'],
  ['Pranav', '', 'Aryan'],
  ['Avinash', '', 'Darade'],
  ['Sonali', '', 'Datar'],
  ['Gautam', '', 'Dixit'],
  ['Hemasekhar', '', 'Dodla'],
  ['Nivetha', '', 'Karthipan'],
  ['Usha', '', 'Komanduru'],
  ['Abinaya', '', 'Manipandi'],
  ['Nagabhushanam', '', 'Nukala'],
  ['Khushboo', '', 'Panjabi'],
  ['Anisha', '', 'R'],
  ['Preethi', '', 'R'],
  ['Ravi Teja', '', 'Dendukuri'],
  ['Maheswari', '', 'Ravichandran'],
  ['Pavithra', '', 'Selvaraj'],
  ['Swapnil', '', 'Shelar'],
  ['Pranit', '', 'Tate'],
];

// Username = first name, lower case, spaces removed (OrangeHRM needs 5+ characters).
// Password = first name as written, spaces removed, + "@123#" (the site requires an upper-case letter).
const USERNAME_OVERRIDES = {}; // e.g. { Usha: 'ushak' } for first names shorter than 5 letters
const usernameFor = (first) => USERNAME_OVERRIDES[first] ?? first.toLowerCase().replace(/\s+/g, '');
const passwordFor = (first) => `${first.replace(/\s+/g, '')}@123#`;

const { HRM_ADMIN_USER, HRM_ADMIN_PASSWORD } = process.env;
if (!HRM_ADMIN_USER || !HRM_ADMIN_PASSWORD) {
  console.error('Set HRM_ADMIN_USER and HRM_ADMIN_PASSWORD first.');
  process.exit(1);
}
if (!ROLE_IDS[ROLE]) {
  console.error(`HRM_USER_ROLE must be one of: ${Object.keys(ROLE_IDS).join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage();
const results = [];

try {
  await page.goto(`${BASE}/web/index.php/auth/login`);
  await page.getByPlaceholder('Username').fill(HRM_ADMIN_USER);
  await page.getByPlaceholder('Password').fill(HRM_ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL(/dashboard/, { timeout: 30_000 });

  const api = async (method, path, data) => {
    const res = await page.request.fetch(`${API}${path}`, { method, data });
    const body = await res.json().catch(() => ({}));
    if (!res.ok()) throw new Error(`${method} ${path} -> ${res.status()} ${JSON.stringify(body)}`);
    return body;
  };

  for (const [firstName, middleName, lastName] of PEOPLE) {
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
    const username = usernameFor(firstName);
    const row = { name: fullName, username, employee: '', login: '' };
    results.push(row);
    try {
      // Employee: reuse an existing one with the exact same name.
      const found = await api('GET', `/pim/employees?limit=50&nameOrId=${encodeURIComponent(fullName)}&includeEmployees=onlyCurrent`);
      let emp = found.data.find((e) =>
        e.firstName === firstName && (e.middleName ?? '') === middleName && e.lastName === lastName);
      if (emp) {
        row.employee = `exists (#${emp.empNumber})`;
      } else if (DRY_RUN) {
        row.employee = 'would create';
      } else {
        emp = (await api('POST', '/pim/employees', { firstName, middleName, lastName })).data;
        row.employee = `created (#${emp.empNumber})`;
      }

      // Login account.
      const users = await api('GET', `/admin/users?limit=50&username=${encodeURIComponent(username)}`);
      if (users.data.some((u) => u.userName === username)) {
        row.login = 'username already taken - skipped';
      } else if (username.length < 5) {
        row.login = 'FAILED: username shorter than 5 characters - add it to USERNAME_OVERRIDES';
      } else if (DRY_RUN || !emp) {
        row.login = `would create (${ROLE})`;
      } else {
        await api('POST', '/admin/users', {
          username,
          password: passwordFor(firstName),
          status: true,
          userRoleId: ROLE_IDS[ROLE],
          empNumber: emp.empNumber,
        });
        row.login = `created (${ROLE})`;
      }
    } catch (err) {
      row.login ||= `FAILED: ${err.message}`;
      if (!row.employee) row.employee = `FAILED: ${err.message}`;
    }
  }
} finally {
  await browser.close();
}

console.table(results);
const failed = results.filter((r) => /FAILED/.test(r.employee + r.login));
process.exit(failed.length ? 1 : 0);
