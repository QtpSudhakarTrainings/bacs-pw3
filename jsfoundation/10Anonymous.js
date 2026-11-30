function Caluculator(a,b,op){
    return op(a,b);
}

let add = function (x,y){
    return x+y;
}

let addResult = Caluculator(10,20,add)
console.log(addResult)

let subResult = Caluculator(20,30,function (x,y){  return x-y;})
console.log(subResult)

let mulResult = Caluculator(2,3, function (x,y){
    return x*y;
})
console.log(mulResult)

// Functions are hoisted
// These are named functions

// Anonymous functions are functions without a name
// We define anonymous functions for callback purposes

// A callback is a function that is passed as an argument to another function 
// and the another function callback the passed function




