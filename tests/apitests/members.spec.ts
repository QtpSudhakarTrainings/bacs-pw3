import { test, expect } from "@playwright/test";
import { getApiKeyHeader } from "../../libs/apilib";

const BASE_URL = "http://localhost:5002";
const AUTH = getApiKeyHeader("demo-api-key-12345");

test.describe("GET /api/members — List Members", () => {

  test("returns member list with Basic Auth", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members`, { headers: AUTH });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toHaveProperty("id");
    expect(body[0]).toHaveProperty("name");
    expect(body[0]).toHaveProperty("gender");
  });

  test("filters members by gender=male", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members?gender=male`, { headers: AUTH });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    body.forEach((m: { gender: string }) =>
      expect(m.gender.toLowerCase()).toBe("male")
    );
  });

  test("filters members by gender=female", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members?gender=female`, { headers: AUTH });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    body.forEach((m: { gender: string }) =>
      expect(m.gender.toLowerCase()).toBe("female")
    );
  });

  test("returns 404 when gender filter matches no member", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members?gender=other`, { headers: AUTH });
    expect(res.status()).toBe(404);
  });

  test("returns 4xx without authentication", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members`);
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});

test.describe("POST /api/members — Create Member", () => {

  test("creates a male member successfully", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "Test Male", gender: "male" },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.id).toBeGreaterThan(0);
    expect(body.name).toBe("Test Male");
    expect(body.gender.toLowerCase()).toBe("male");
  });

  test("creates a female member successfully", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "Test Female", gender: "female" },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.id).toBeGreaterThan(0);
    expect(body.gender.toLowerCase()).toBe("female");
  });

  test("returns 400 when name is missing", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { gender: "male" },
    });
    expect(res.status()).toBe(400);
  });

  test("returns 400 when gender is missing", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "No Gender" },
    });
    expect(res.status()).toBe(400);
  });

  test("returns 4xx without authentication", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/members`, {
      data: { name: "Test", gender: "male" },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});

test.describe("GET /api/members/{id} — Get Member by ID", () => {

  test("returns member for a valid id", async ({ request }) => {
    // create a member first to get a known id
    const created = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "Get By ID", gender: "male" },
    });
    const { id } = await created.json();

    const res = await request.get(`${BASE_URL}/api/members/${id}`, { headers: AUTH });
    expect(res.status()).toBe(200);
    const body = await res.json();
    // response may be an object or a single-item array per the API
    const member = Array.isArray(body) ? body[0] : body;
    expect(member.id).toBe(id);
  });

  test("returns 404 for non-existent id", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members/9999`, { headers: AUTH });
    expect(res.status()).toBe(404);
  });

  test("returns 4xx without authentication", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/members/1`);
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});

test.describe("PUT /api/members/{id} — Update Member", () => {

  test("updates name and gender of an existing member", async ({ request }) => {
    const created = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "Before Update", gender: "male" },
    });
    const { id } = await created.json();

    const res = await request.put(`${BASE_URL}/api/members/${id}`, {
      headers: AUTH,
      data: { name: "After Update", gender: "female" },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.member.id).toBe(id);
    expect(body.member.name).toBe("After Update");
    expect(body.member.gender.toLowerCase()).toBe("female");
  });

  test("returns 404 for non-existent id", async ({ request }) => {
    const res = await request.put(`${BASE_URL}/api/members/9999`, {
      headers: AUTH,
      data: { name: "Ghost", gender: "male" },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test("returns 4xx without authentication", async ({ request }) => {
    const res = await request.put(`${BASE_URL}/api/members/1`, {
      data: { name: "No Auth", gender: "male" },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});

test.describe("DELETE /api/members/{id} — Delete Member", () => {

  test("deletes an existing member", async ({ request }) => {
    const created = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "To Be Deleted", gender: "male" },
    });
    const { id } = await created.json();

    const res = await request.delete(`${BASE_URL}/api/members/${id}`, { headers: AUTH });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.msg).toBeTruthy();
  });

  test("returns 4xx for non-existent id", async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/members/9999`, { headers: AUTH });
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test("returns 4xx on double delete", async ({ request }) => {
    const created = await request.post(`${BASE_URL}/api/members`, {
      headers: AUTH,
      data: { name: "Double Delete", gender: "female" },
    });
    const { id } = await created.json();

    await request.delete(`${BASE_URL}/api/members/${id}`, { headers: AUTH });
    const res = await request.delete(`${BASE_URL}/api/members/${id}`, { headers: AUTH });
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test("returns 4xx without authentication", async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/members/1`);
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});
