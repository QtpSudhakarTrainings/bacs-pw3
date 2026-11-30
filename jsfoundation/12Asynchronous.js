setTimeout(() => {
    console.log("Printing after 5 seconds");

    setTimeout(() => { 
        console.log("Printing after 4 seconds"); 
    }, 4000);

}, 5000);


setTimeout(function () {
    console.log("Printing after 3 seconds");
}, 3000);
