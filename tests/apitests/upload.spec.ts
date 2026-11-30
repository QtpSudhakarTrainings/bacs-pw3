import { test, expect } from "@playwright/test";
import { getApiKeyHeader } from "../../libs/apilib";
import * as fs from "fs";
import * as path from "path";

const BASE_URL = "http://localhost:5002";
const AUTH = getApiKeyHeader("demo-api-key-12345");

test.describe("POST /api/upload — File Upload", () => {

  test("uploads a valid PNG image successfully", async ({ request }) => {
    const filePath = path.resolve(__dirname, "../../files/orangehrm-logo.png");
    const fileBuffer = fs.readFileSync(filePath);

    const res = await request.post(`${BASE_URL}/api/upload`, {
      headers: { ...AUTH },
      multipart: {
        file: { name: "orangehrm-logo.png", mimeType: "image/png", buffer: fileBuffer },
      },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.message).toContain("uploaded");
    expect(body.url).toMatch(/^http/);
  });

  test("returns 400 when uploading an invalid file type", async ({ request }) => {
    const fileBuffer = Buffer.from("this is a plain text file");

    const res = await request.post(`${BASE_URL}/api/upload`, {
      headers: { ...AUTH },
      multipart: {
        file: { name: "sample.txt", mimeType: "text/plain", buffer: fileBuffer },
      },
    });
    expect(res.status()).toBe(400);
  });

  test("returns 4xx/5xx when no file is attached", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/upload`, { headers: AUTH });
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test("returns 4xx without authentication", async ({ request }) => {
    const filePath = path.resolve(__dirname, "../../files/orangehrm-logo.png");
    const fileBuffer = fs.readFileSync(filePath);

    const res = await request.post(`${BASE_URL}/api/upload`, {
      multipart: {
        file: { name: "orangehrm-logo.png", mimeType: "image/png", buffer: fileBuffer },
      },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

});
