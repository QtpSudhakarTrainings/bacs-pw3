import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5002";

test.describe("POST /api/auth/login — JWT Auth", () => {

  test("returns Bearer token with valid credentials", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: "admin", password: "admin" },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token_type).toBe("Bearer");
    expect(body.access_token).toBeTruthy();
    expect(body.expires_in).toBe("1h");
  });

  test("returns 401 with wrong password", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: "admin", password: "wrongpassword" },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("invalid_credentials");
  });

  test("returns 401 with wrong username", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: "unknownuser", password: "admin" },
    });
    expect(res.status()).toBe(401);
  });

  test("returns 4xx with empty body", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/auth/login`, { data: {} });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});

test.describe("POST /oauth/token — OAuth2 Client Credentials", () => {

  test("returns Bearer token with valid client credentials", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/oauth/token`, {
      data: { grant_type: "client_credentials", client_id: "demo-client", client_secret: "demo-secret" },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token_type).toBe("Bearer");
    expect(body.access_token).toBeTruthy();
    expect(body.expires_in).toBe(3600);
  });

  test("returns 401 with invalid client_secret", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/oauth/token`, {
      data: { grant_type: "client_credentials", client_id: "demo-client", client_secret: "wrong-secret" },
    });
    expect(res.status()).toBe(401);
  });

  test("returns 400 with unsupported grant_type", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/oauth/token`, {
      data: { grant_type: "password", client_id: "demo-client", client_secret: "demo-secret" },
    });
    expect(res.status()).toBe(400);
  });

  test("returns 401 with invalid client_id", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/oauth/token`, {
      data: { grant_type: "client_credentials", client_id: "invalid-client", client_secret: "demo-secret" },
    });
    expect(res.status()).toBe(401);
  });

});
