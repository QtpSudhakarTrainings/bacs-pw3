import { test, expect } from "@playwright/test"
import { getBasicAuthHeader, getApiKeyHeader } from "../../libs/apilib"

test("API Test1 for Get Basic Authentication",async ({request})=>{

    let response = await request.get("http://localhost:5002/api/members",{
        headers: getBasicAuthHeader("admin", "admin")
    });

    expect(response.ok()).toBeTruthy();
    //verify status code
    expect(response.status()).toBe(200);
    // let rBody  = await response.body();
    // console.log(JSON.parse(rBody.toString()));
    let rJson = await response.json();
    console.log(rJson);
})

test("API Test2 with API Key based authentication",async ({request})=>{

    let response = await request.get("http://localhost:5002/api/members",{
        headers: getApiKeyHeader("demo-api-key-12345")
    });

    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);
    let rJson = await response.json();
    console.log(rJson);
})