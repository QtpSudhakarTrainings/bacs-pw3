
//in javascript, variable declaration uses let 
// and const.

// By default we dont need to declare variable
// But declaration is programming standard
// keeping "use strict" at start of line enables strict mode.

"use strict"

let x=10;
let y=20;
let z=x+y;
console.log(z)
x=110
console.log(z)
z=x+y
console.log(z)

// Here x,y,z are variables
// we can change variable value in other lines

const COMPANY="BACS" //string
console.log(COMPANY)
// COMPANY="CFC"// it will fail
// const variables cannot be reassigned.

// number, string, boolean

let isExist = true

// undefined
let a; //declared but not defined with any value

let data = [10,20,30]; // Array, Object type
console.log("printing 2nd index value from array",data[1])

let toolData = { // JSon Object
    "name": "playwright",
    version: 1.65,
    languages: ["JavaScript", "TypeScript", "Java","Python"]
}
console.log(toolData.languages)

// number, string, boolean, object, undefined, null
