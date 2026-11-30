// passing a function to another function

function Calculator(a,b,op){
    return op(a,b);
}

function add(x,y){
    return x+y;
}

function mul(x,y){
    return x*y;
}

let addResult = Calculator(10,20,add)

console.log(addResult)

let mulResult = Calculator(10,20,mul)

console.log(mulResult)

// anonymous function : function name is not required
let subResult = Calculator(10,20,function (x,y){ // anonymous function
    return x-y;
})

console.log(subResult)

let divResult = Calculator(10,20, (x,y)=>x/y) //Arrow Function

console.log(divResult)