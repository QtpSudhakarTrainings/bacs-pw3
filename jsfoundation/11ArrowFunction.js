// Its expression syntax for defining anonynous functions
// Its like a shorthand syntax for defining anonymous functions

// Arrow function syntax
//  ()=>{}

// (parameters) => { body }
// Example:

function addNamed(x, y) {
    return x + y;
}
let add = function (x, y) { return x + y; }
let addArrow = (x, y) => { return x + y; }

// () is optional for single parameter functions
// Example:
let square = x => { return x * x; }

// {} is optional for single line body functions
// in this case, the return is implicit
let squareImplicit = x => x * x;

function squareNamed(x) {
    return x * x;
}


