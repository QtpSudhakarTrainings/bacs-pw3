// Asyncrhonous: JS doesnt wait for previous statement to complete before moving to the next one
// Initially callbacks are used to handle this. 
// But they can lead to callback hell and make the code hard to read and maintain.
// They Promisses are introduced
// But promises became then chains. It became difficult to manage when there are multiple asynchronous operations.
// in ES2017, async/await was introduced to handle asynchronous operations more elegantly.
// the function must start with async and await before promise calls
// await must be in side of a async function and await will have impact only before promise calls
// await will wait for promise to settle (either fulfilled or rejected) before moving to the next statement
// almost all playwright statement returns a promise

// The promisses will have 3 states
// 1) Pending: Initial state, neither fulfilled nor rejected
// 2) Fulfilled: Operation completed successfully
// 3) Rejected: Operation failed

// call the promise using .then() for fulfilled and .catch() for rejected states

// Create user function promise: 3 seconds
// update user function promise: 1 seconds

//syntax of promise creation is
/* 
new Promise((res, rej)=>{
        //perform all actions
        if(success){
            res("Operation successful");
        } else {
            rej("Operation failed");
        }
    })

*/

// both resolved, rejected are callbacks again

// using promise: promise.then(()=>{}).catch(()=>{})
// then callback will be called on resolved 
// catch callback will be called on rejected

// create user promise: 3 seconds
function createUser() {

    return new Promise((resolve, reject) => {
        let success = true; // Simulate success or failure
        setTimeout(() => {
            if(success){
                resolve("User created");
            } else {
                reject("User creation failed");
            }
        }, 3000);
    });
}

function updateUser() {

    return new Promise((resolve, reject) => {
        let success = true; // Simulate success or failure
        setTimeout(() => {
            if(success){
                resolve("User updated");
            } else {
                reject("User update failed");
            }
        }, 1000);
    });
}

// createUser().then((message) => {
//     console.log(message);
//     return updateUser();
// }).then((message) => {
//     console.log(message);
// }).catch((error) => {
//     console.log(error);
// });

// async function manageUser() { //driver function to manage user creation and update

//     await createUser();
//     await updateUser();
//     console.log("User management inside async function completed");
// }

// manageUser().then(() => {
//     console.log("User management completed");
// }).catch((error) => {
//     console.log(error);
// });

//IIFE (Immediately Invoked Function Expression) with async/await
(async function() {
        await createUser();
        await console.log("Creating user...");
        await updateUser();
        console.log("User management inside IIFE completed");
})().then(() => {
    console.log("User management completed");
}).catch((error) => {
    console.log(error);
});

(()=> {
    console.log("Immediately Invoked Function Expression executed");
})() // IIFE executed immediately
