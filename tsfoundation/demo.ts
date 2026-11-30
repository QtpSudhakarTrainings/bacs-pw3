let x: number = 10;

// in typescript we can use variable : with type annotations
// example: let x: number = 10;

let y: string = "Hello";

// we can also use type annotations with functions
function addDemo(a: number, b: number): number {
    return a + b;
}

console.log(addDemo(5, 10));
// addDemo(5, "10"); // error: Argument of type 'string' is not assignable to parameter of type 'number'.
// addDemo(5); // error: Expected 2 arguments, but got 1.

// we can also use type annotations with arrays
let numbers: number[] = [1, 2, 3];
let strings: string[] = ["a", "b", "c"];
console.log(numbers);
console.log(strings);
// we can also use type annotations with objects
let person: { name: string; age: number } = { name: "John", age: 30 };
console.log(person);

let str ="sudhakar"
// str =10; // shows error based on initialized value

// Typescript will be compled using tsc and creates a js file
// the js file will be executed
// tsc <filepath> will create js. Execute js file using node <filepath.js>

// typescript is only for development and will be compiled to JavaScript for execution.
// ts-node, tsx used for executing typescript directly
// the conversion will be internal to libraries like ts-node and tsx
// fro node 24 onwards, we can use node command to execute TypeScript files directly using the --loader ts-node/esm option.
// node <tsfilepath>
// It can execute indeendent ts files

// we still need to use ts-node, tsx for executing TypeScript files directly in development.
// for playwright tests we dont need to use any external tools like ts-node or tsx, it can handle TypeScript files directly.