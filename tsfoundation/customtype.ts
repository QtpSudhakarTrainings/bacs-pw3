type tool={
    name: string;
    version: number;
}

let tool1: tool = {
    name: "Playwright",
    version:1.65
}

console.log(tool1);


type credentials = { // Custom type for user credentials
    userName: string;
    password: string;
    otp?: string; // Optional field for one-time password
}

function login(creds: credentials){
    console.log(`Logging in with username: ${creds.userName} and password: ${creds.password}`);
}

let adminCreds: credentials = {
    userName: "admin",
    password: "admin123"
};

login(adminCreds);