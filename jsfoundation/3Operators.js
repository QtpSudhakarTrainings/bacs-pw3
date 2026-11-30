
// + is also used for string concatenation.
// Arithmetic operators: +, -, *, /, %
// Assignment operators: =, +=, -=, *=, /=, %=
// Comparison operators: ==, ===, !=, !==, >, <, >=, <=
// Logical operators: &&, ||, !


let x=10
let y="10"

console.log(x + y);

console.log(x + Number(y));

// Number() converts a value to a number.
// String() converts a value to a string.
// Boolean() converts a value to a boolean.

console.log(Boolean(0));

console.log(x==y); // true, because == converts the string to a number.
console.log(x===y); // false, because === does not convert types.
// === strict equality checks both value and type.

// == compare value
// === compare both value and type.

let place="hyderabad";