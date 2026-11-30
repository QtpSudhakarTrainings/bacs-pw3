//for loop

// counter
// starting point
// end point
// how to count

//print number 5 for 8 times

for (let i = 10; i <= 17; i++) {//i=i+1
    console.log(5)
}

// print numbers from 1 to 10
for (let i = 1; i <= 10; i++) {
    console.log(i)
}

// print numbers from 10 to 1
for (let i = 10; i >= 1; i--) {
    console.log(i)
}

// print numbers from 10 to 100
for (let i = 10; i <= 100; i++) { //i=i+2
    if (i % 2 == 1) {
        console.log(i)
    }
}

// for loop is used to execute a block of code for specific number of times
// while/do loop are used execute block of code until condition fail

let isBusArrived = true;
while(!isBusArrived){ // while execute 0 or more times
    console.log("Bus not arrived")
}

do{ // do execute 1 or more times
    console.log("Bus not arrived")
} while (!isBusArrived);