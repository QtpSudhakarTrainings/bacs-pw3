// promise then catch : this is promises
// try catch finally: this is general code error handling
// try block: contains the actual execution code
// catch block: handles any errors that occur in the try block
// finally block: executes code regardless of whether an error occurred or not

// syntax errors: deviations from the correct syntax of the language
// If there is any syntax error, it will be caught by the JavaScript engine before execution
// try catch will not catch syntax errors, it only catches runtime errors

// Runtime errors occur during the execution of the code and can be caught by try catch
// trying to use an undefined variable will cause a runtime error
// catch block will catch the run time error

// 1. Handle the error by executing an alternative code
// 2. Log the error and make throw the failure
// on failure execution will stop
// If error not thrown, the execution will be continued after try block

try {
    // code that may throw an error
    let arr = [10, 20, 30]; // example code that may throw an error
    console.log(arr.hello());
    //line
    //line
    //line
} catch (error) {
    console.log("An error occurred:");
    throw error;
} finally {
    console.log("This will always execute");
}

console.log("Execution continues after try-catch-finally");

// in selenium
// All web functions with trycatch block, with reporting, logging

// with playwright reporting, tracing
// use try blocks when dealing with 3rd party libraries or APIs to handle potential errors gracefully

// entertext function with try catch for error handling
function enterText(element, text) {
    try {
        // code for entering text
        element.value = text;
    } catch (error) {
        console.log("An error occurred while entering text:");
        throw error;
    } finally {
        console.log("Attempted to enter text");
    }
}

// syntax error
// reference error : occurs when a non-existent variable is accessed
// type error : occurs when a value is not of the expected type
// range error : occurs when a numeric value is outside the allowed range
// eval error : deprecated
// URI error : not commonly used, occurs when global URI handling functions are used incorrectly

// type error example
try {
    let num = 5;
    num.toUpperCase(); // this will throw a type error
} catch (error) {
    console.log("Caught a type error:", error);
}

// range error example
try {
    let arr = new Array(-1); // this will throw a range error
} catch (error) {
    console.log("Caught a range error:", error);
}