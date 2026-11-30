function add(a, b) {
    return a + b;
}

console.log(add(5, 10));

function mul(a, b) {
    return a * b;
}
console.log(mul(5)); //NaN (Not a Number) because the second parameter is undefined
console.log(mul(5, 2)); //10, both parameters are provided
// By default all parametres are optional in javascript

// You can provide default values to avoid undefined
function mulWithDefault(a, b = 1) {// b has a default value of 1
    return a * b;
}
console.log(mulWithDefault(5)); // 5, because b defaults to 1
console.log(mulWithDefault(5, 2)); // 10, both parameters are provided

// Rest parameter
function AddNumbers(...numbers) { // rest parameter to collect all arguments into an array()
    // Rest paramter accepts any number of values
    let sum = 0;
    for(let i = 0; i < numbers.length; i++) {
        sum=sum+numbers[i];
    }
    return sum;
}

let resultNumber = AddNumbers(10,20,30)
console.log(resultNumber)

let arr = [30,40,50]
let result = AddNumbers(...arr) //Spread operator
console.log(result)
// in function parameters using ... comes rest parameter
// while calling the function using ... becomes spread

let [v1, v2, v3] = [100,200,300]; // Destructuring assignment to extract values from array
console.log(v1, v2, v3); // 100 200 300