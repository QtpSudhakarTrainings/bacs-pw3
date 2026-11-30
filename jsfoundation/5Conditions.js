// if condition
// switch case

let n = 10;
if (n % 2 == 1) {
    console.log(n + " is odd number")
} else {
    console.log(n + " is even number")
}

//find which is bigger
let x = 10;
let y = 10;

if (x > y) {
    console.log(x + " is greater than " + y)
} else if (y > x) {
    console.log(y + " is greater than " + x)
} else {
    console.log("both are equal")
}

let day = 2;

switch (day) {
    case 1:
        console.log("Sunday")
        break;
    case 2:
        console.log("Monday")
        break;
    case 3:
        console.log("Tuesday")
        break;
    case 4:
        console.log("Wednesday")
        break;
    case 5:
        console.log("Thursday")
        break;
    case 6:
        console.log("Friday")
        break;
    case 7:
        console.log("Saturday")
        break;
    default:
        console.log("Invalid day")
        break;
}