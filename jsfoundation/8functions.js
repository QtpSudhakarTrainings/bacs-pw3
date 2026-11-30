// Functions are reusable code blocks that perform a specific task.
// A function retuns value if return statement is used
// If no return statement is used, the function returns undefined.
// return is the last executable statement

// write a function to add two numbers
function add(a, b) {
    return a + b;
}

let res = add(10, 20);
console.log(res);

// function fname(parameters){ return value; }

function GetDenominations(n) {
    let den = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
    for (let i of den) {

        let nOfden = Math.floor(n / i)
        if (nOfden != 0) {
            console.log(nOfden + "*" + i + "=" + nOfden * i)
            n = n % i
        }
    }
}

GetDenominations(9999);
GetDenominations(1111);

function getOddNumbers(rStart, rEnd){

    for (let i = rStart; i <= rEnd; i++) {
        if (i % 2 !== 0) {
            console.log(i);
        }
    }
}

getOddNumbers(1, 10);
getOddNumbers(30, 100);

// find a number exist in an array
function findNumber(arr, num) {

    //[10,20,30,40,50]
    //30
    for(n of arr){
        if(n==num){
            // console.log(num+" exist in "+arr)
            return true
        }
    }
    return false;

}

let dt = [10,20,30,40];
let fval = 100
let isValExist = findNumber(dt,fval)

console.log(isValExist)